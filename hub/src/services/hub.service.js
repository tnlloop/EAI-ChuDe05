const axios = require('axios');
const config = require('../config');
const AppError = require('../utils/AppError');
const eventRepository = require('../repositories/event.repository');
const logService = require('./log.service');
const { validateEventPayload } = require('../validators/event.validator');

function classifyAxiosError(err) {
  if (err.response) {
    const remoteError = err.response.data && err.response.data.error;
    return {
      httpStatus: err.response.status,
      code: (remoteError && remoteError.code) || `HTTP_${err.response.status}`,
      message: (remoteError && remoteError.message) || err.message,
      remoteData: err.response.data || null,
    };
  }

  if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
    return {
      httpStatus: null,
      code: 'TARGET_TIMEOUT',
      message: `Request timed out after ${config.targetTimeoutMs}ms`,
      remoteData: null,
    };
  }

  return {
    httpStatus: null,
    code: err.code || 'TARGET_UNAVAILABLE',
    message: err.message || 'Unable to connect to target service',
    remoteData: null,
  };
}

async function forwardToTarget(target, eventData) {
  const startedAt = Date.now();
  const payload = target.transformPayload(eventData);

  try {
    const response = await axios.post(target.url, payload, {
      timeout: config.targetTimeoutMs,
      headers: { 'Content-Type': 'application/json' },
    });

    const durationMs = Date.now() - startedAt;
    logService.record({
      registrationId: eventData.registrationId,
      action: 'FORWARD_SUCCESS',
      target: target.service,
      method: target.method,
      url: target.url,
      httpStatus: response.status,
      durationMs,
    });

    return {
      service: target.service,
      name: target.name,
      url: target.url,
      success: true,
      httpStatus: response.status,
      durationMs,
      error: null,
      response: response.data,
    };
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    const classified = classifyAxiosError(err);

    logService.record({
      registrationId: eventData.registrationId,
      action: 'FORWARD_FAILED',
      target: target.service,
      method: target.method,
      url: target.url,
      httpStatus: classified.httpStatus,
      durationMs,
      error: `${classified.code}: ${classified.message}`,
    });

    return {
      service: target.service,
      name: target.name,
      url: target.url,
      success: false,
      httpStatus: classified.httpStatus,
      durationMs,
      error: {
        code: classified.code,
        message: classified.message,
      },
      response: classified.remoteData,
    };
  }
}

async function processEvent(payload) {
  const startedAt = Date.now();
  const rawRegistrationId =
    payload && typeof payload.registrationId === 'string' && payload.registrationId.trim()
      ? payload.registrationId.trim()
      : null;

  logService.record({
    registrationId: rawRegistrationId,
    action: 'EVENT_RECEIVED',
    method: 'POST',
    url: '/events',
  });

  let eventData;
  try {
    eventData = validateEventPayload(payload);
  } catch (err) {
    err.registrationId = rawRegistrationId;
    logService.record({
      registrationId: rawRegistrationId,
      action: 'EVENT_REJECTED',
      method: 'POST',
      url: '/events',
      httpStatus: err.status || 400,
      durationMs: Date.now() - startedAt,
      error: `${err.code || 'VALIDATION_ERROR'}: ${err.message}`,
    });
    throw err;
  }

  const enabledTargets = config.getEnabledTargets();
  const connectionCount = config.getConnectionCount();

  // Chuyen tiep song song toi cac dich vu dich dang bat
  const results = await Promise.all(
    enabledTargets.map((target) => forwardToTarget(target, eventData))
  );

  const succeededCount = results.filter((r) => r.success).length;
  const failedCount = results.length - succeededCount;
  const allSucceeded = results.length > 0 && failedCount === 0;
  const allFailed = results.length > 0 && succeededCount === 0;
  const partialFailure = succeededCount > 0 && failedCount > 0;

  const targetsMap = {};
  for (const r of results) {
    targetsMap[r.service] = {
      service: r.service,
      url: r.url,
      success: r.success,
      httpStatus: r.httpStatus,
      durationMs: r.durationMs,
      error: r.error,
    };
  }

  const totalDurationMs = Date.now() - startedAt;
  const finalHttpStatus = allSucceeded ? 200 : partialFailure ? 207 : 502;
  const finalAction = allSucceeded
    ? 'EVENT_COMPLETED'
    : partialFailure
      ? 'EVENT_PARTIAL_FAILURE'
      : 'EVENT_FAILED';

  logService.record({
    registrationId: eventData.registrationId,
    action: finalAction,
    method: 'POST',
    url: '/events',
    httpStatus: finalHttpStatus,
    durationMs: totalDurationMs,
    error: allSucceeded ? null : `${failedCount}/${results.length} target(s) failed`,
  });

  const savedEvent = eventRepository.create({
    registrationId: eventData.registrationId,
    studentId: eventData.studentId,
    courseId: eventData.courseId,
    courseName: eventData.courseName,
    fee: eventData.fee,
    eventType: eventData.eventType,
    connectionCount,
    allSucceeded,
    partialFailure,
    httpStatus: finalHttpStatus,
    durationMs: totalDurationMs,
    targets: targetsMap,
  });

  return {
    httpStatus: finalHttpStatus,
    registrationId: eventData.registrationId,
    allSucceeded,
    partialFailure,
    allFailed,
    message: allSucceeded
      ? 'Event forwarded to all targets successfully'
      : partialFailure
        ? 'Event forwarded with partial failures'
        : 'All target services failed to process event',
    data: {
      eventId: savedEvent.eventId,
      mode: 'hub',
      eventType: eventData.eventType,
      connectionCount,
      allSucceeded,
      partialFailure,
      summary: {
        totalTargets: results.length,
        succeeded: succeededCount,
        failed: failedCount,
      },
      targets: targetsMap,
      results,
    },
  };
}

function listEvents(filter) {
  return eventRepository.findAll(filter);
}

function getEventByIdOrRegistration(id) {
  const item = eventRepository.findByIdOrRegistration(id);
  if (!item) {
    throw new AppError(404, 'NOT_FOUND', `Event or registrationId "${id}" not found`);
  }
  return item;
}

function clearEvents() {
  eventRepository.clear();
}

module.exports = {
  processEvent,
  listEvents,
  getEventByIdOrRegistration,
  clearEvents,
};

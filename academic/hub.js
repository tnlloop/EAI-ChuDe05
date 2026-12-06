const axios = require('axios');

function getHubConfig(options = {}) {
  const baseUrl = (options.hubUrl || process.env.HUB_URL || 'http://localhost:3005')
    .trim()
    .replace(/\/+$/, '');
  const timeoutMs = Number(options.timeoutMs || process.env.HUB_TIMEOUT_MS) || 5000;
  return { baseUrl, timeoutMs };
}

/**
 * Module tich hop che do Hub-and-Spoke cho dich vu Academic.
 * Academic CHI gui yeu cau duy nhat toi POST {HUB_URL}/events,
 * khong biet va khong goi truc tiep LMS, Finance hay Notification.
 */
async function integrateHub(registration, options = {}) {
  const { baseUrl, timeoutMs } = getHubConfig(options);
  const eventsUrl = `${baseUrl}/events`;
  const registrationId = registration && registration.registrationId ? registration.registrationId : null;

  const payload = {
    registrationId,
    studentId: registration && registration.studentId,
    courseId: registration && registration.courseId,
    courseName: registration && registration.courseName,
    fee: registration && registration.fee,
  };
  if (registration && registration.eventType) {
    payload.eventType = registration.eventType;
  }

  try {
    const response = await axios.post(eventsUrl, payload, {
      timeout: timeoutMs,
      headers: { 'Content-Type': 'application/json' },
    });

    const body = response.data || {};
    const data = body.data || {};
    const allSucceeded = Boolean(body.success && data.allSucceeded !== false);

    return {
      registrationId,
      mode: 'Hub-and-Spoke',
      hubUrl: eventsUrl,
      hubAvailable: true,
      connectionCount: data.connectionCount ?? null,
      httpStatus: response.status,
      success: allSucceeded,
      partialFailure: Boolean(data.partialFailure),
      message: body.message || 'Event processed by Integration Hub',
      summary: data.summary || null,
      targets: data.targets || {},
      results: Array.isArray(data.results) ? data.results : [],
      error: allSucceeded ? null : body.error || null,
    };
  } catch (err) {
    if (err.response) {
      const body = err.response.data || {};
      const data = body.data || {};
      return {
        registrationId,
        mode: 'Hub-and-Spoke',
        hubUrl: eventsUrl,
        hubAvailable: true,
        connectionCount: data.connectionCount ?? null,
        httpStatus: err.response.status,
        success: false,
        partialFailure: Boolean(data.partialFailure),
        message: (body.error && body.error.message) || err.message,
        summary: data.summary || null,
        targets: data.targets || {},
        results: Array.isArray(data.results) ? data.results : [],
        error: body.error || { code: `HTTP_${err.response.status}`, message: err.message },
      };
    }

    const isTimeout = err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT';
    return {
      registrationId,
      mode: 'Hub-and-Spoke',
      hubUrl: eventsUrl,
      hubAvailable: false,
      connectionCount: null,
      httpStatus: null,
      success: false,
      partialFailure: false,
      message: isTimeout
        ? `Integration Hub timed out after ${timeoutMs}ms`
        : 'Cannot connect to Integration Hub',
      summary: null,
      targets: {},
      results: [],
      error: {
        code: isTimeout ? 'HUB_TIMEOUT' : 'HUB_UNAVAILABLE',
        message: err.message,
      },
    };
  }
}

module.exports = {
  integrateHub,
  sendToHub: integrateHub,
};

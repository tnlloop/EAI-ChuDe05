const config = require('../config');
const hubService = require('../services/hub.service');
const { ok, list, fail } = require('../utils/response');

async function postEvent(req, res, next) {
  try {
    const result = await hubService.processEvent(req.body);

    if (result.allSucceeded) {
      return ok(res, {
        status: result.httpStatus,
        registrationId: result.registrationId,
        message: result.message,
        data: result.data,
      });
    }

    return fail(res, {
      status: result.httpStatus,
      registrationId: result.registrationId,
      code: result.partialFailure ? 'PARTIAL_FAILURE' : 'ALL_TARGETS_FAILED',
      message: result.message,
      data: result.data,
    });
  } catch (err) {
    return next(err);
  }
}

function listEvents(req, res) {
  const filter = {
    registrationId: req.query.registrationId ? String(req.query.registrationId).trim() : undefined,
    studentId: req.query.studentId ? String(req.query.studentId).trim() : undefined,
    courseId: req.query.courseId ? String(req.query.courseId).trim() : undefined,
  };
  const items = hubService.listEvents(filter);
  return list(res, { items });
}

function getEvent(req, res, next) {
  try {
    const item = hubService.getEventByIdOrRegistration(req.params.id);
    return ok(res, {
      registrationId: item.registrationId,
      message: 'Event found',
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

function clearEvents(req, res) {
  hubService.clearEvents();
  return ok(res, { message: 'Events cleared', data: { cleared: true } });
}

function getRoutes(req, res) {
  const routes = config.getRoutes().map((r) => ({
    service: r.service,
    name: r.name,
    method: r.method,
    url: r.url,
    enabled: r.enabled,
  }));

  return ok(res, {
    message: 'Active Hub routing table',
    data: {
      inbound: {
        from: 'academic',
        method: 'POST',
        path: '/events',
      },
      notificationEnabled: config.isNotificationEnabled(),
      connectionCount: config.getConnectionCount(),
      targets: routes,
    },
  });
}

module.exports = {
  postEvent,
  listEvents,
  getEvent,
  clearEvents,
  getRoutes,
};

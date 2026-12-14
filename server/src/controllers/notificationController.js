const DeviceToken = require('../models/DeviceToken');
const { notifyUser } = require('../services/fcmService');
const { success, error } = require('../utils/apiResponse');

exports.registerToken = async (req, res) => {
  const { token, platform = 'android' } = req.body;
  if (!token) return error(res, 'token required', 400);

  await DeviceToken.findOneAndUpdate(
    { token },
    { user: req.user._id, token, platform, isActive: true },
    { upsert: true, new: true }
  );

  return success(res, null, 'Device token registered');
};

exports.deregisterToken = async (req, res) => {
  const { token } = req.body;
  if (!token) return error(res, 'token required', 400);
  await DeviceToken.findOneAndUpdate({ token, user: req.user._id }, { isActive: false });
  return success(res, null, 'Device token deregistered');
};

/**
 * Dev/test helper: send a test push to the requesting user's devices.
 */
exports.testPush = async (req, res) => {
  await notifyUser(req.user._id, {
    title: '🚀 CareerLaunch Test',
    body: 'Push notifications are working!',
    data: { type: 'test' },
  });
  return success(res, null, 'Test push sent (check device or server console)');
};

exports.listTokens = async (req, res) => {
  const tokens = await DeviceToken.find({ user: req.user._id });
  return success(res, { tokens });
};

const success = (res, data, message = 'Success', status = 200) => {
  return res.status(status).json({ success: true, message, data });
};

const error = (res, message = 'Error', status = 400, errors = null) => {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(status).json(body);
};

module.exports = { success, error };

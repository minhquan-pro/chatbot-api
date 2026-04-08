function responseMiddleware(_req, res, next) {
  res.success = (data, status = 200) => {
    res.status(status).json({ success: true, data });
  };

  res.error = (message, status = 400, extra = {}) => {
    res.status(status).json({ success: false, message, ...extra });
  };

  next();
}

module.exports = responseMiddleware;

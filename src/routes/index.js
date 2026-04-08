const express = require("express");
const fs = require("fs");
const path = require("path");

const router = express.Router();
const routesDir = __dirname;

fs.readdirSync(routesDir)
  .filter((f) => f.endsWith(".routes.js"))
  .forEach((file) => {
    const name = file.replace(/\.routes\.js$/, "");
    const mount = require(path.join(routesDir, file));
    const sub = express.Router();
    mount(sub);
    router.use(`/${name}`, sub);
  });

module.exports = router;

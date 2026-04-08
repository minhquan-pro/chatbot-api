require("dotenv").config();

const express = require("express");
const cors = require("cors");
const pusher = require("./src/libs/pusher");
const responseMiddleware = require("./src/middlewares/response.middleware");
const errorMiddleware = require("./src/middlewares/error.middleware");
const apiRoutes = require("./src/routes");

const app = express();
const port = process.env.PORT || 8000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(responseMiddleware);

app.use("/api", apiRoutes);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.use(errorMiddleware);

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});

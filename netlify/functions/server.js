process.env.NETLIFY = "1";

const serverless = require("serverless-http");
const app = require("../../server");

module.exports.handler = serverless(app);

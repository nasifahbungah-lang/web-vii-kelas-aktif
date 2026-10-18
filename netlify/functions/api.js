const serverless = require("serverless-http");

process.env.NETLIFY = "true";

const app = require("../../server");

exports.handler = serverless(app);

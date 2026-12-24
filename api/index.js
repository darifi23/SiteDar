'use strict';
// Vercel serverless entry: all routes are rewritten here (see vercel.json,
// original path passed as ?__path=/...). Delegates to the shared app handler
// in ../server.js — same code path as local `node server.js`.
const { handler } = require('../server.js');
module.exports = handler;

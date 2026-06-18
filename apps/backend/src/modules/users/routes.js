const express = require('express');

function createUsersRouter() {
  return express.Router();
}

module.exports = {
  createUsersRouter,
};

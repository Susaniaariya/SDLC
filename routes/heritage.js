const express = require("express");
const router = express.Router();

const heritageController = require("../controllers/heritage");

router.get("/", heritageController.index);

module.exports = router;

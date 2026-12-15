const express = require("express");
const router = express.Router();

const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn } = require("../middleware");
const bookingController = require("../controllers/booking");

router.post(
  "/listings/:listingId",
  isLoggedIn,
  wrapAsync(bookingController.create),
);

router.get("/", isLoggedIn, wrapAsync(bookingController.guestBookings));

router.get("/host", isLoggedIn, wrapAsync(bookingController.hostBookings));

router.get("/:id", isLoggedIn, wrapAsync(bookingController.show));

router.post("/:id/approve", isLoggedIn, wrapAsync(bookingController.approve));

router.post("/:id/decline", isLoggedIn, wrapAsync(bookingController.decline));

router.post("/:id/cancel", isLoggedIn, wrapAsync(bookingController.cancel));

module.exports = router;

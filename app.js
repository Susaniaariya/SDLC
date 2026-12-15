// Load environment variables FIRST
require("dotenv").config();

const express = require("express");
const app = express();
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const session = require("express-session");
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");

const ExpressError = require("./utils/ExpressError.js");
const User = require("./models/user.js");
const Listing = require("./models/listing.js");
const MongoStorePackage = require("connect-mongo");
const MongoStore = MongoStorePackage.default || MongoStorePackage;
const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");
const hostRouter = require("./routes/host.js");
const bookingRouter = require("./routes/booking");
const heritageRouter = require("./routes/heritage");
// MongoDB connection
const MONGO_URL =
  process.env.MONGO_URL || "mongodb://127.0.0.1:27017/YatraStay";

mongoose
  .connect(MONGO_URL)
  .then(() => console.log("Connected to YatraStay database"))
  .catch((err) => console.error("DB Connection Error:", err));

// EJS configuration
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// General middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

// Session configuration
// Session configuration
// Session configuration
app.use(
  session({
    store: MongoStore.create({
      mongoUrl: MONGO_URL,
      collectionName: "sessions",
      ttl: 7 * 24 * 60 * 60,
    }),
    secret: process.env.SECRET || "development-secret-change-this",
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 7 * 24 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    },
  }),
);
// Flash middleware
app.use(flash());

// Passport configuration
app.use(passport.initialize());
app.use(passport.session());

passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// GLOBAL EJS LOCALS
// These variables are available in every EJS page and include.
app.use((req, res, next) => {
  res.locals.success = req.flash("success") || [];
  res.locals.error = req.flash("error") || [];
  res.locals.currUser = req.user || null;

  next();
});

// ROUTES
app.use("/", userRouter);
app.use("/listings", listingRouter);
app.use("/listings", reviewRouter);
app.use("/host", hostRouter);
app.use("/bookings", bookingRouter);

// HOME PAGE
app.get("/", async (req, res, next) => {
  try {
    const featured = await Listing.find({}).limit(4);
    res.render("home.ejs", { featured });
  } catch (err) {
    next(err);
  }
});


app.use((req, res, next) => {
  console.log("UNMATCHED REQUEST:", req.method, req.originalUrl);
  next();
});
app.use("/heritage", heritageRouter);
// 404 HANDLER
app.use((req, res, next) => {
  next(new ExpressError(404, "Page Not Found"));
});

// ERROR HANDLER
app.use((err, req, res, next) => {
  console.error(err);

  const statusCode = typeof err.statusCode === "number" ? err.statusCode : 500;

  const message = err.message || "Something went wrong";

  res.status(statusCode).render("error.ejs", { message });
});

// START SERVER
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`YatraStay server is listening on port ${PORT}`);
});
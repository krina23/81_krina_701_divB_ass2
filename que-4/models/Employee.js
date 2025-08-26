const mongoose = require("mongoose");

const EmployeeSchema = new mongoose.Schema({
  empId: String,
  name: String,
  email: String,
  password: String,
  salary: Number,
});

module.exports = mongoose.model("Employee", EmployeeSchema);

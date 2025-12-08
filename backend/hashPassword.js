// client-manager/hashPassword.js
const bcrypt = require('bcrypt');

const plainPassword = process.env.ADMIN_PASSWORD || "1234@";
const saltRounds = 10;

bcrypt.hash(plainPassword, saltRounds, (err, hash) => {
  if (err) throw err;
  console.log("Hashed password:", hash);
  console.log("\n✅ Copy this hash to your .env file as ADMIN_PASSWORD_HASH");
});
const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;
const USERS_FILE = path.join(__dirname, "users.json");

app.use(express.json());

function readUsers() {
  const data = fs.readFileSync(USERS_FILE, "utf-8");
  return JSON.parse(data);
}

function writeUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

app.post("/user", (req, res) => {
  const { name, age, email } = req.body;
  const users = readUsers();

  if (users.some((u) => u.email === email)) {
    return res.status(400).json({ message: "Email already exists." });
  }

  const newUser = {
    id: users.length > 0 ? Math.max(...users.map((u) => u.id)) + 1 : 1,
    name,
    age,
    email,
  };

  users.push(newUser);
  writeUsers(users);
  res.status(201).json({ message: "User added successfully." });
});

app.patch("/user/:id", (req, res) => {
  const users = readUsers();
  const user = users.find((u) => u.id === Number(req.params.id));

  if (!user) {
    return res.status(404).json({ message: "User ID not found." });
  }

  const { name, age, email } = req.body;
  if (name !== undefined) user.name = name;
  if (age !== undefined) user.age = age;
  if (email !== undefined) user.email = email;

  writeUsers(users);
  const updatedField = Object.keys(req.body)[0];
  res.json({ message: `User ${updatedField} updated successfully.` });
});

function deleteUser(req, res) {
  const id = req.params.id !== undefined ? Number(req.params.id) : req.body.id;
  let users = readUsers();
  const userExists = users.some((u) => u.id === id);

  if (!userExists) {
    return res.status(404).json({ message: "User ID not found." });
  }

  users = users.filter((u) => u.id !== id);
  writeUsers(users);
  res.json({ message: "User deleted successfully." });
}

app.delete("/user/:id", deleteUser);
app.delete("/user", deleteUser);

app.get("/user/getByName", (req, res) => {
  const users = readUsers();
  const user = users.find((u) => u.name === req.query.name);

  if (!user) {
    return res.status(404).json({ message: "Username not found." });
  }

  res.json(user);
});

app.get("/user", (req, res) => {
  const users = readUsers();
  res.json(users);
});

app.get("/user/filter", (req, res) => {
  const minAge = Number(req.query.minAge);
  const users = readUsers();
  const filtered = users.filter((u) => u.age >= minAge);

  if (filtered.length === 0) {
    return res.status(404).json({ message: "No user found." });
  }

  res.json(filtered);
});

app.get("/user/:id", (req, res) => {
  const users = readUsers();
  const user = users.find((u) => u.id === Number(req.params.id));

  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }

  res.json(user);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

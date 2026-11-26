require("dotenv").config();
const express = require("express");
const path = require("path");
const apiRoutes = require("./routes/api");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));
app.use("/api", apiRoutes);

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/filme.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "filme.html"));
});

app.get("/serie.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "serie.html"));
});

app.get("/browse", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "browse.html"));
});

app.get("/browse.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "browse.html"));
});

// Route aliases - original
app.get("/generos", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "browse.html"));
});

app.get("/anos", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "browse.html"));
});

app.get("/filmes.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "filme.html"));
});

app.get("/series.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "serie.html"));
});

app.use((req, res) => {
  res.status(404).send("Página não encontrada");
});

app.listen(PORT, () => {
  console.log("FILMEBOM running on http://localhost:" + PORT);
});
// server.js
import express from "express";
import cors from "cors";
import pg from "pg";
import bcrypt from "bcrypt";

const app = express();
const port = 5000;

// Middleware
app.use(cors());
app.use(express.json()); // pour lire le JSON du frontend

// PostgreSQL connection
const { Pool } = pg;
const pool = new Pool({
  user: "postgres",       // ton utilisateur PostgreSQL
  host: "localhost",      // ou "db" si tu es dans Docker Compose
  database: "mydb",       // nom de ta base
  password: "password",   // mot de passe
  port: 5432
});

// ----------------- ROUTE INSCRIPTION -----------------
app.post("/register", async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Tous les champs sont requis" });
  }

  try {
    // Vérifier si l'email existe déjà
    const existing = await pool.query("SELECT * FROM users WHERE email=$1", [email]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: "Email déjà utilisé" });
    }

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insérer l'utilisateur dans la base
    await pool.query(
      "INSERT INTO users (name, email, password) VALUES ($1, $2, $3)",
      [name, email, hashedPassword]
    );

    res.status(201).json({ message: "Utilisateur créé avec succès" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
});

// ----------------- ROUTE LOGIN -----------------
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Tous les champs sont requis" });
  }

  try {
    const result = await pool.query("SELECT * FROM users WHERE email=$1", [email]);
    const user = result.rows[0];

    if (!user) {
      return res.status(400).json({ message: "Email ou mot de passe incorrect" });
    }

    // Vérifier le mot de passe
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(400).json({ message: "Email ou mot de passe incorrect" });
    }

    res.status(200).json({ message: `Bienvenue ${user.name}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
});

// ----------------- LANCER LE SERVEUR -----------------
app.listen(port, () => {
  console.log(`Backend démarré sur http://localhost:${port}`);
});

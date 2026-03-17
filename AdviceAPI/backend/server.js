import express from "express";
import { env } from "./config/env.js";
import pool from "./config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const app = express();
app.use(express.json());

try {
  const connection = await pool.getConnection();
  await connection.query("SELECT 1"); // Force actual DB query to verify connection
  connection.release();
  console.log("Connected succesfully to the database");
} catch (error) {
  console.error("An error occurred connecting to database:", error.message);
}

//CREATE SYSTEM USER
app.post("/user", async (req, res) => {
  try {
    const { fullname, email, username, password } = req.body;
    if (
      !fullname.trim() ||
      !email.trim() ||
      !username.trim() ||
      !password.trim()
    ) {
      return res.status(400).json({
        message:
          "All fields are required, please verify and resubmit hdsfbsdbfj",
      });
    }

    const [result] = await pool.query(
      "SELECT username, email FROM users WHERE username = ? OR email = ?",
      [username.trim(), email.trim()],
    );
    if (result.length > 0) {
      return res.status(409).json({
        message: "Username or email already taken, please choose another",
      });
    }

    const hashedPassword = await bcrypt.hash(password.trim(), 10);

    const newUserQuery =
      "INSERT INTO users (fullname, username, email, password) VALUES (?,?,?,?)";

    const [newUserResult] = await pool.query(newUserQuery, [
      fullname.trim(),
      username.trim(),
      email.trim(),
      hashedPassword,
    ]);

    if (newUserResult.affectedRows === 0) {
      return res.status(500).json({
        message: "Unable to create new user, please try again later",
      });
    }
    return res.status(201).json({
      message: "User created succesfully",
      id: newUserResult.insertId,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server Error Occured",
      errorMessage: error,
    });
  }
});

//USER LOGIN
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username.trim() || !password.trim()) {
      return res.status(400).json({
        message: "Username and password is madatory",
      });
    }
    const [result] = await pool.query(
      "SELECT id, fullname, username, email, password FROM users WHERE username = ?",
      [username.trim()],
    );

    if (result.length === 0) {
      return res.status(404).json({
        message: "User details not found",
      });
    }
    const userData = result[0];
    const hashedPassword = userData.password;
    const checkPassword = await bcrypt.compare(password.trim(), hashedPassword);
    if (!checkPassword) {
      return res.status(404).json({
        message: "Invalid Credentials, please try again",
      });
    }
    const payload = {
      id: userData.id,
      email: userData.email,
      fullname: userData.fullname,
    };
    const token = jwt.sign(payload, env.jwtSecret, {
      expiresIn: env.jwtExpiresIn,
    });
    return res.status(200).json({
      message: "User succesfully Logged in",
      token: token,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server Error Occured",
      errorMessage: error,
    });
  }
});

//MIDDLE WARE
function authenticateToken(req, res, next) {
  const authHeaderDetails = req.headers.authorization;

  if (!authHeaderDetails) {
    return res.status(401).json({
      message: "Missing header details",
    });
  }
  const token = authHeaderDetails.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "You need a bearer token in the Authorization header",
    });
  }
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({
      message: "Invalid or Expired",
      error: err,
    });
  }
}

app.get("/", authenticateToken, async (req, res) => {
  try {
    const randomAdviceQuery =
      "SELECT id, advice_description FROM advice ORDER BY RAND() LIMIT 1";
    const [result] = await pool.query(randomAdviceQuery);
    if (result.length === 0) {
      return res.status(404).json({
        message: "No advice found!, please try again later",
      });
    }
    return res.status(200).json({
      id: result[0].id,
      advice: result[0].advice_description,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server Error Occured",
      errorMessage: error,
    });
  }
});

// 1. SEARCH FOR ADVICE(S) BY KEYWORD
// Protected endpoint: returns all advice matching the keyword in advice_description
// NOTE: This route must be defined BEFORE /advice/:id so "search" is not matched as an ID
app.get("/advice/search", authenticateToken, async (req, res) => {
  try {
    const keyword = req.query.keyword?.trim();
    if (!keyword) {
      return res.status(400).json({
        message: "Keyword is required. Use ?keyword=your_search_term",
      });
    }

    // Use LIKE for partial matching; %keyword% finds advice containing the keyword
    const [result] = await pool.query(
      "SELECT id, advice_description, created_by, updated_by, created_at, updated_at FROM advice WHERE advice_description LIKE ?",
      [`%${keyword}%`]
    );

    return res.status(200).json({
      count: result.length,
      advice: result,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server Error Occurred",
      errorMessage: error.message,
    });
  }
});

// 2. SEARCH FOR ADVICE BY ID
// Protected endpoint: returns a single advice by its ID
app.get("/advice/:id", authenticateToken, async (req, res) => {
  try {
    const adviceId = parseInt(req.params.id, 10);
    if (isNaN(adviceId) || adviceId < 1) {
      return res.status(400).json({
        message: "Invalid advice ID. Please provide a valid positive integer.",
      });
    }

    const [result] = await pool.query(
      "SELECT id, advice_description, created_by, updated_by, created_at, updated_at FROM advice WHERE id = ?",
      [adviceId]
    );

    if (result.length === 0) {
      return res.status(404).json({
        message: "Advice not found with the given ID.",
      });
    }

    return res.status(200).json(result[0]);
  } catch (error) {
    return res.status(500).json({
      message: "Server Error Occurred",
      errorMessage: error.message,
    });
  }
});

// 3. CREATE NEW ADVICE
// Protected endpoint: creates a new advice; created_by is set from JWT payload
app.post("/advice", authenticateToken, async (req, res) => {
  try {
    const { advice_description } = req.body;

    if (!advice_description || !advice_description.trim()) {
      return res.status(400).json({
        message: "advice_description is required and cannot be empty.",
      });
    }

    const userId = req.user.id;

    const [result] = await pool.query(
      "INSERT INTO advice (advice_description, created_by, updated_by) VALUES (?, ?, ?)",
      [advice_description.trim(), userId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(500).json({
        message: "Unable to create advice. Please try again later.",
      });
    }

    return res.status(201).json({
      message: "Advice created successfully",
      id: result.insertId,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server Error Occurred",
      errorMessage: error.message,
    });
  }
});

// 4. UPDATE AN ADVICE
// Protected endpoint: updates an existing advice by ID; updated_by is set from JWT
app.put("/advice/:id", authenticateToken, async (req, res) => {
  try {
    const adviceId = parseInt(req.params.id, 10);
    if (isNaN(adviceId) || adviceId < 1) {
      return res.status(400).json({
        message: "Invalid advice ID. Please provide a valid positive integer.",
      });
    }

    const { advice_description } = req.body;

    if (!advice_description || !advice_description.trim()) {
      return res.status(400).json({
        message: "advice_description is required and cannot be empty.",
      });
    }

    const userId = req.user.id;

    const [result] = await pool.query(
      "UPDATE advice SET advice_description = ?, updated_by = ? WHERE id = ?",
      [advice_description.trim(), userId, adviceId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Advice not found with the given ID.",
      });
    }

    return res.status(200).json({
      message: "Advice updated successfully",
      id: adviceId,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server Error Occurred",
      errorMessage: error.message,
    });
  }
});

// 5. DELETE AN ADVICE
// Protected endpoint: deletes an advice by ID
app.delete("/advice/:id", authenticateToken, async (req, res) => {
  try {
    const adviceId = parseInt(req.params.id, 10);
    if (isNaN(adviceId) || adviceId < 1) {
      return res.status(400).json({
        message: "Invalid advice ID. Please provide a valid positive integer.",
      });
    }

    const [result] = await pool.query("DELETE FROM advice WHERE id = ?", [
      adviceId,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Advice not found with the given ID.",
      });
    }

    return res.status(200).json({
      message: "Advice deleted successfully",
      id: adviceId,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server Error Occurred",
      errorMessage: error.message,
    });
  }
});

const PORT = env.appPort;
app.listen(PORT, () => {
  console.log(`Application running on http://localhost:${PORT}`);
  console.log("The End");
});

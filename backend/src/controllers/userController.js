// import express from "express";
// import bd from "../models/index.js";
// import {
//   hashPassword,
//   comparePassword,
//   generateToken,
//   blacklistToken
// } from "../services/authService.js";
// const { User } = bd;

// export default function userController({ authMiddleware, getCache, setCache, delCache }) {
//   const router = express.Router();

//   // ------------------- LOGIN -------------------
//   router.post("/login", async (req, res) => {
//     const { email, password } = req.body;
//     try {
//       const user = await User.findOne({ where: { email } });
//       if (!user) return res.status(401).json({ error: "Credenciais inválidas" });

//       const isValid = await bcrypt.compare(password, user.passwordHash);
//       if (!isValid) return res.status(401).json({ error: "Credenciais inválidas" });

//       const token = jwt.sign(
//         { id: user.id, email: user.email },
//         process.env.JWT_SECRET,
//         { expiresIn: process.env.JWT_EXPIRES_IN || "1h" }
//       );

//       return res.json({ accessToken: token, refreshToken: token }); // se quiser, crie refresh separado
//     } catch (err) {
//       console.error(err);
//       res.status(500).json({ error: "Erro ao fazer login" });
//     }
//   });

//   // ------------------- REGISTER -------------------
//   router.post("/register", async (req, res) => {
//     const { name, email, password } = req.body;
//     try {
//       const hash = await bcrypt.hash(password, 10);
//       const user = await User.create({ name, email, passwordHash: hash });
//       res.status(201).json({ id: user.id, email: user.email, name: user.name });
//     } catch (err) {
//       console.error(err);
//       res.status(500).json({ error: "Erro ao registrar usuário" });
//     }
//   });


//   return router;
// }

import express from "express";
import bd from "../models/index.js";
import {
  hashPassword,
  comparePassword,
  generateToken,
  blacklistToken
} from "../services/authService.js";

const { User } = bd;

export default function userController({ authMiddleware, getCache, setCache, delCache }) {
  const router = express.Router();

  // Registrar usuário
  router.post("/register", async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password)
        return res.status(400).json({ error: "Email e senha obrigatórios" });

      const exists = await User.findOne({ where: { email } });
      if (exists)
        return res.status(400).json({ error: "Email já cadastrado" });

      const passwordHash = await hashPassword(password);

      const user = await User.create({ email, passwordHash });

      // (Opcional) Limpa cache se tiver algo relacionado a usuários
      if (delCache) delCache("users");

      return res.status(201).json({ id: user.id, email: user.email });
    } catch (err) {
      return res.status(500).json({ error: "Erro ao criar usuário" });
    }
  });

  // Login
  router.post("/login", async (req, res) => {
    try {
      const { email, password } = req.body;

      const user = await User.findOne({ where: { email } });
      if (!user) return res.status(400).json({ error: "Credenciais inválidas" });

      const valid = await comparePassword(password, user.passwordHash);
      if (!valid) return res.status(400).json({ error: "Credenciais inválidas" });

      const token = generateToken(user);

      return res.json({
        token,
        user: { id: user.id, email: user.email },
      });
    } catch (err) {
      return res.status(500).json({ error: "Erro ao fazer login" });
    }
  });

  // Logout
  router.post("/logout", authMiddleware, async (req, res) => {
    const token = req.headers.authorization.split(" ")[1];
    await blacklistToken(token);
    return res.json({ message: "Logout OK (token invalidado)" });
  });

    // ------------------- GET PROFILE -------------------
  router.get("/profile", authMiddleware, async (req, res) => {
    try {
      const user = await User.findByPk(req.user.id, {
        attributes: ["id", "name", "email", "photo"],
      });
      if (!user) return res.status(404).json({ error: "Usuário não encontrado" });
      res.json(user);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao buscar perfil" });
    }
  });

  // ------------------- UPDATE PROFILE -------------------
  router.put("/profile", authMiddleware, async (req, res) => {
    const { name, email, photo } = req.body;
    try {
      const user = await User.findByPk(req.user.id);
      if (!user) return res.status(404).json({ error: "Usuário não encontrado" });

      await user.update({ name, email, photo });
      res.json(user);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao atualizar perfil" });
    }
  });


  return router;
}


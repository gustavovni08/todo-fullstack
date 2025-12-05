import express from "express";
import bd from "../models/index.js";

const { Task } = bd;

export default function taskController({ authMiddleware, getCache, setCache, delCache }) {
  const router = express.Router(); // <-- aqui

  // GET /tasks (cache)
  router.get("/", authMiddleware, async (req, res) => {
    const cacheKey = "tasks:all";

    try {
      const cached = await getCache(cacheKey);
      if (cached) {
        console.log("CACHE HIT ->", cacheKey);
        return res.json({ fromCache: true, data: cached });
      }

      console.log("CACHE MISS ->", cacheKey);

      const tasks = await Task.findAll();
      await setCache(cacheKey, tasks, 60);

      res.json({ fromCache: false, data: tasks });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao buscar tarefas" });
    }
  });

  // POST /tasks
  router.post("/", authMiddleware, async (req, res) => {
    const { description } = req.body;
    if (!description) return res.status(400).json({ error: "Descrição obrigatória" });

    try {
      const task = await Task.create({ description, completed: false });
      await delCache("tasks:all");
      await delCache(`tasks:id:${task.id}`);

      res.status(201).json(task);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao criar tarefa" });
    }
  });

  // GET /tasks/:id
  router.get("/:id", authMiddleware, async (req, res) => {
    const { id } = req.params;
    const cacheKey = `tasks:id:${id}`;

    try {
      const cached = await getCache(cacheKey);
      if (cached) {
        console.log("CACHE HIT ->", cacheKey);
        return res.json({ fromCache: true, data: cached });
      }

      console.log("CACHE MISS ->", cacheKey);

      const task = await Task.findByPk(id);
      if (!task) return res.status(404).json({ error: "Tarefa não encontrada" });

      await setCache(cacheKey, task, 60);

      res.json({ fromCache: false, data: task });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao buscar tarefa" });
    }
  });

  // PUT /tasks/:id
  router.put("/:id", authMiddleware, async (req, res) => {
    const { id } = req.params;
    const { description, completed } = req.body;

    try {
      const task = await Task.findByPk(id);
      if (!task) return res.status(404).json({ error: "Tarefa não encontrada" });

      await task.update({ description, completed });

      await delCache("tasks:all");
      await delCache(`tasks:id:${id}`);

      res.json(task);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao atualizar tarefa" });
    }
  });

  // DELETE /tasks/:id
  router.delete("/:id", authMiddleware, async (req, res) => {
    const { id } = req.params;

    try {
      const deleted = await Task.destroy({ where: { id } });
      if (!deleted) return res.status(404).json({ error: "Tarefa não encontrada" });

      await delCache("tasks:all");
      await delCache(`tasks:id:${id}`);

      res.status(204).send();
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Erro ao deletar tarefa" });
    }
  });

  return router;
}

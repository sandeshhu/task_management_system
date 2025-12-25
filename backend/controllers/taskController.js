const Task = require("../models/Task");

//
// CREATE TASK
//
exports.createTask = async (req, res) => {
  try {
    const { title, description, priority, status } = req.body;

    // Duplicate title (same user, not deleted)
    const duplicate = await Task.findOne({
      title,
      userId: req.userId,
      isDeleted: false
    });

    if (duplicate) {
      return res.status(400).json({ message: "Task title already exists" });
    }

    // Auto status logic
    const finalStatus = priority === "High" ? "In Progress" : status;

    await Task.create({
      title,
      description,
      priority,
      status: finalStatus,
      userId: req.userId
    });

    res.status(201).json({ message: "Task created successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

//
// GET TASKS (filter + search + sorting)
//
exports.getTasks = async (req, res) => {
  try {
    const { status, search } = req.query;

    let filter = { userId: req.userId, isDeleted: false };

    if (status) filter.status = status;
    if (search) filter.title = { $regex: search, $options: "i" };

    // Sort: newest first
    let tasks = await Task.find(filter).sort({ createdAt: -1 });

    // Then priority: High > Medium > Low
    const priorityOrder = { High: 1, Medium: 2, Low: 3 };
    tasks = tasks.sort(
      (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
    );

    res.json(tasks);
  } catch {
    res.status(500).json({ message: "Server error" });
  }
};

//
// GET SINGLE TASK
//
exports.getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task || task.isDeleted) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (task.userId.toString() !== req.userId) {
      return res.status(403).json({ message: "Forbidden" });
    }

    res.json(task);
  } catch {
    res.status(500).json({ message: "Server error" });
  }
};

//
// UPDATE TASK
//
exports.updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task || task.isDeleted) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (task.userId.toString() !== req.userId) {
      return res.status(403).json({ message: "Forbidden" });
    }

    // Prevent Completed → Pending
    if (task.status === "Completed" && req.body.status === "Pending") {
      return res
        .status(400)
        .json({ message: "Completed task cannot move back to Pending" });
    }

    Object.assign(task, req.body);
    await task.save();

    res.json({ message: "Task updated successfully" });
  } catch {
    res.status(500).json({ message: "Server error" });
  }
};

//
// SOFT DELETE
//
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task || task.isDeleted) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (task.userId.toString() !== req.userId) {
      return res.status(403).json({ message: "Forbidden" });
    }

    task.isDeleted = true;
    await task.save();

    res.json({ message: "Task deleted successfully" });
  } catch {
    res.status(500).json({ message: "Server error" });
  }
};


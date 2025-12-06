export {};

import express from "express";
import { createClient } from "@supabase/supabase-js";

const router = express.Router();

// Use SERVICE ROLE key here (never expose this key to frontend)
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_KEY!
);

// GET all users for admin dashboard
router.get("/users", async (_req, res) => {
  try {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers();

    if (error) {
      console.error("Supabase admin error:", error);
      return res.status(500).json({ error: error.message });
    }

    res.status(200).json(data);
  } catch (err: any) {
    console.error("Server error:", err.message);
    res.status(500).json({ error: "Server error while fetching users." });
  }
});

export default router;
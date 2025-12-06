import express from "express";
import { createClient } from "@supabase/supabase-js";

const router = express.Router();

// Supabase admin client (Service Role Key required)
const supabaseAdmin = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_KEY!
);

router.post("/addUser", async (req, res) => {
  const { email, password, full_name, role } = req.body;

  if (!email || !password || !full_name) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    // Create user in Supabase Auth
    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, role, status: "active" },
    });

    if (userError) throw userError;

    //const userId = userData.user?.id;

    // Insert into "profiles" table
    /*const { error: profileError } = await supabaseAdmin.from("profiles").insert([
      {
        id: userId,
        //email,
        full_name,
        role,
        status: "active",
        //created_at: new Date(),
      },
    ]);

    if (profileError) throw profileError;*/

    res.status(200).json({ message: "User created successfully" });
  } catch (error:any) {
    console.error("Error adding user:", error.message);
    res.status(500).json({ error: error.message });
  }
});

export default router;

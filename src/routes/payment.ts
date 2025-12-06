import { Router } from "express";
import axios from "axios";
import { createClient } from "@supabase/supabase-js";
import { generateOrderId } from "../utils/generateorderId";

const router = Router();

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_KEY!
);

// Create payment session
router.post("/", async (req, res) => {
  try {
    const { user_id, amount, first_name, last_name, email, phone, projectIds } = req.body;
    const order_id = generateOrderId();

        // ✅ Validate input
    if (!Array.isArray(projectIds) || projectIds.length === 0) {
      return res.status(400).json({ error: "projectIds must be a non-empty array" });
    }

    // ✅ Create one purchase record per project_id
    const purchaseRecords = projectIds.map((project_id: string) => ({
      order_id,
      user_id,
      price: amount,
      project_id,
      purchased_at: new Date().toISOString(),
    }));

    // Store pending payment
    //await supabase.from("payments").insert([{ user_id, order_id, amount, status: "pending" }]);
        const { data: purchaseData, error: insertError } = await supabase
      .from("purchases")
      .insert(purchaseRecords)
      /*.insert([
        {
          order_id,     // using your generated ID as order_id
          user_id,
          price:amount,
          project_id:projectIds,
          purchased_at: new Date().toISOString(), // optional, if not auto-generated
        },
      ])*/
      .select();

    if (insertError) {
      console.error("Error inserting purchase:", insertError.message);
      return res.status(500).json({ error: "Failed to record purchase in database" });
    }
    
    const payload = {
      order_id,
      amount,
      customer_id: user_id,
      customer_email: email,
      customer_phone: phone,
      payment_page_client_id: process.env.HDFC_PAYMENT_PAGE_CLIENT_ID,
      action: "paymentPage",
      currency: "INR",
      return_url: "http://localhost:5175/payment/callback",
      description: "Complete your payment",
      first_name,
      last_name,
    };

    const response = await axios.post(
      "https://smartgatewayuat.hdfcbank.com/session",
      payload,
      {
        headers: {
          Authorization: `Basic ${process.env.HDFC_BASE64_API_KEY}`,
          "Content-Type": "application/json",
          "x-merchantid": process.env.HDFC_MERCHANT_ID,
          "x-customerid": user_id,
        },
      }
    );

    //console.log("HDFC Session Response:", response.data);

    res.json({ payment_link: response.data.payment_links?.web, order_id });
  } catch (error: any) {
    console.error(error.response?.data || error.message);
    res.status(500).json({ error: "Payment session creation failed" });
  }
});

// Check order status
/*router.get("/status/:orderId", async (req, res) => {
  try {
    const { orderId } = req.params;
    //const { customer_id } = req.query;
    const customer_id = String(req.query.customer_id || "default_customer_id");

    const response = await axios.get(
      `https://smartgatewayuat.hdfcbank.com/orders/${orderId}`,
      {
        headers: {
          Authorization: `Basic ${process.env.HDFC_BASE64_API_KEY}`,
          version: "2023-06-30",
          "Content-Type": "application/x-www-form-urlencoded",
          "x-merchantid": process.env.HDFC_MERCHANT_ID,
          "x-customerid": customer_id,
        },
      }
    );

    console.log("HDFC Status Api Response:", response.data);
    res.json(response.data);
  } catch (error: any) {
    console.error(error.response?.data || error.message);
    res.status(500).json({ error: "Failed to fetch order status" });
  }
});

// Update payment status
router.post("/update-status", async (req, res) => {
  try {
    const { order_id, status } = req.body;
    await supabase.from("payments").update({ status }).eq("order_id", order_id);
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to update payment status" });
  }
});*/

export default router;

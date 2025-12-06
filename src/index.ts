import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
//import dotenv from "dotenv";
import axios from "axios";
import { createClient } from "@supabase/supabase-js";
import paymentRoutes from "./routes/payment";
import userRoutes from "./routes/userRoutes";
import adminUsersRoute from "./routes/adminUsers";

//dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/payment", paymentRoutes);
app.use("/api", userRoutes);
app.use("/api/admin", adminUsersRoute);

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_KEY!
);

app.all("/payment/callback", async (req, res) => {
  try{
  console.log("Received HDFC callback", req.method, req.body);
  
    // Extract order_id (depends on HDFC's payload structure)
  const order_id = req.body?.order_id || req.query?.order_id;
  const customer_id = req.body?.sdk_payload?.payload?.customerId;

  if (!order_id) {
    console.warn("Missing order_id in callback");
    return res.redirect("http://localhost:5173/payment/callback?payment_status=FAILED");
  }

      // Call HDFC Order Status API
    const statusResponse = await axios.get(
      `https://smartgatewayuat.hdfcbank.com/orders/${order_id}`,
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

    //console.log(statusResponse.data);
    const orderStatus = String(statusResponse?.data.status || "UNKNOWN");
    //console.log("Final order status:", orderStatus);

    // Update DB
    const { error: updateError } = await supabase
      .from("purchases")
      .update({ status: orderStatus })
      .eq("order_id", order_id);

    if (updateError) console.error("Failed to update order status:", updateError.message);

    // Redirect user to frontend with final result
    let redirectUrl = "http://localhost:5173/payment/callback";
    if (orderStatus === "CHARGED") redirectUrl += "?payment_status=SUCCESS";
    else if (orderStatus === "JUSPAY_DECLINED") redirectUrl += "?payment_status=FAILED";
    else redirectUrl += "?payment_status=CANCELLED";

    res.redirect(redirectUrl);
  } catch (err: any) {
    console.error("Error in callback:", err.message);
    res.redirect("http://localhost:5173/payment/callback?payment_status=FAILED");
  }


  // Redirect the user to your frontend
  //res.redirect("http://localhost:5173/payment/callback");
});

// Health check
app.get("/", (_, res) => {
  res.send("✅ Backend is running!");
});

const PORT = process.env.PORT || 5000;


app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
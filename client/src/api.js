
const API_URL = "http://localhost:5000/api";

export async function getDeliveries() {
  try {
    const response = await fetch(`${API_URL}/deliveries`);
    if (!response.ok) throw new Error("Failed to fetch deliveries");
    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error("API Error:", error);
    return [];
  }
}

export async function getCustomers() {
  try {
    const response = await fetch(`${API_URL}/users`);
    if (!response.ok) throw new Error("Failed to fetch customers");
    const result = await response.json();

    return (result.data || []).filter(
      (user) => user.role === "customer"
    );
  } catch (error) {
    console.error("Customer API Error:", error);
    return [];
  }
}

export async function createDelivery(deliveryData) {
  const response = await fetch(`${API_URL}/deliveries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(deliveryData)
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to create delivery");
  }

  return result.data;
}

export async function getAgents() {
  try {
    const response = await fetch(`${API_URL}/users`);
    if (!response.ok) throw new Error("Failed to fetch delivery agents");
    const result = await response.json();

    return (result.data || []).filter(
      (user) => user.role === "delivery_agent"
    );
  } catch (error) {
    console.error("Agent API Error:", error);
    return [];
  }
}

// Find deliveries near a GPS location
export async function getNearbyDeliveries(
  longitude,
  latitude,
  maxDistance
) {
  const params = new URLSearchParams({
    longitude,
    latitude,
    maxDistance
  });

  const response = await fetch(
    `${API_URL}/geo/nearby?${params.toString()}`
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Nearby search failed");
  }

  return result;
}

// Get delivery reports using MongoDB aggregation
export async function getDeliveryReports() {
  const response = await fetch(`${API_URL}/deliveries/reports`);
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || "Failed to fetch delivery reports");
  }

  return result.data;
}

// Get delivery agent performance
export async function getAgentPerformance() {
  const response = await fetch(
    `${API_URL}/deliveries/agent-performance`
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || "Failed to fetch agent performance"
    );
  }

  return result.data || [];
}

// NEW: Get status history for a specific delivery
export async function getDeliveryHistory(deliveryId) {
  const response = await fetch(
    `${API_URL}/deliveries/${deliveryId}/history`
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || "Failed to fetch delivery history"
    );
  }

  return result.data;
}

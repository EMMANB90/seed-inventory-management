
const API_URL = 'http://localhost:5000/api';

export async function getItems() {
  const response = await fetch(`${API_URL}/items`);
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Failed to load inventory');
  }

  return result.data;
}

export async function createItem(item) {
  const response = await fetch(`${API_URL}/items`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(item),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Failed to create item');
  }

  return result.data;
}

export async function getMovements() {
  const response = await fetch(`${API_URL}/movements`);
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Failed to load movements');
  }

  return result.data;
}

export async function recordMovement(movement) {
  const response = await fetch(`${API_URL}/movements`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(movement),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Failed to record movement');
  }

  return result.data;
}
export async function getLowStockItems() {
  const response = await fetch(
    `${API_URL}/items/analytics/low-stock`
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || 'Failed to retrieve low-stock items'
    );
  }

  return result.data;
}
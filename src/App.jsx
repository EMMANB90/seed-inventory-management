
import { useEffect, useState } from 'react';
import {
  getItems,
  createItem,
  recordMovement,
  getMovements,getLowStockItems
} from './services/api';
import './App.css';
import { supabase } from './lib/supabase';

function App() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [sortBy, setSortBy] = useState('name');
const [sortDirection, setSortDirection] = useState('asc');
const [currentPage, setCurrentPage] = useState(1);
const [user, setUser] = useState(null);
const [userRole, setUserRole] = useState(null);
const [authLoading, setAuthLoading] = useState(true);
const [authError, setAuthError] = useState('');

const itemsPerPage = 5;
const [formData, setFormData] = useState({
  name: '',
  type: 'Seed',
  unit: 'kg',
  stock: '',
  reorder_level: ''
});
const [saving, setSaving] = useState(false);
const [formError, setFormError] = useState('');
const [showMovementForm, setShowMovementForm] = useState(false);
const [movementData, setMovementData] = useState({
  item_id: '',
  qty: '',
  direction: 'IN'
});
const [movementError, setMovementError] = useState('');
const [movementSuccess, setMovementSuccess] = useState('');
const [savingMovement, setSavingMovement] = useState(false);
const [lowStockData, setLowStockData] = useState([]);
const [loadingLowStock, setLoadingLowStock] = useState(true);
const [lowStockError, setLowStockError] = useState('');

  async function loadItems() {
    try {
      setLoading(true);
      setError('');
      const data = await getItems();
      setItems(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);
  useEffect(() => {
  loadMovements();
}, []);
useEffect(() => {
  loadLowStock();
}, []);
useEffect(() => {
  let mounted = true;

  async function handleSession(session) {
    if (!mounted) return;

    const currentUser = session?.user ?? null;
    setUser(currentUser);

    if (!currentUser) {
      setUserRole(null);
      setAuthLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('inventory_user_roles')
      .select('role')
      .eq('user_id', currentUser.id)
      .single();

    if (!mounted) return;

    if (error) {
      console.error('Role retrieval error:', error.message);
      setUserRole(null);
    } else {
      setUserRole(data.role);
    }

    setAuthLoading(false);
  }

  supabase.auth.getSession().then(({ data }) => {
    handleSession(data.session);
  });

  const {
    data: { subscription }
  } = supabase.auth.onAuthStateChange((_event, session) => {
    handleSession(session);
  });

  return () => {
    mounted = false;
    subscription.unsubscribe();
  };
}, []);
  const totalItems = items.length;
  const totalStock = items.reduce(
    (total, item) => total + Number(item.stock),
    0
  );

  const lowStockItems = items.filter(
    item => Number(item.stock) < Number(item.reorder_level)
  );

  function handleInputChange(e) {
  const { name, value } = e.target;

  setFormData(previous => ({
    ...previous,
    [name]: value
  }));
}
const [movements, setMovements] = useState([]);
const [loadingMovements, setLoadingMovements] = useState(true);
const [movementHistoryError, setMovementHistoryError] = useState('');
async function handleAddItem(e) {
  e.preventDefault();

  try {
    setSaving(true);
    setFormError('');

    await createItem({
      ...formData,
      stock: Number(formData.stock),
      reorder_level: Number(formData.reorder_level)
    });

    setFormData({
      name: '',
      type: 'Seed',
      unit: 'kg',
      stock: '',
      reorder_level: ''
    });

    setShowForm(false);
    await loadItems();
    await loadMovements();
  } catch (err) {
    setFormError(err.message);
  } finally {
    setSaving(false);
  }
}
function handleMovementChange(e) {
  const { name, value } = e.target;

  setMovementData(previous => ({
    ...previous,
    [name]: value
  }));
}

async function handleRecordMovement(e) {
  e.preventDefault();

  try {
    setSavingMovement(true);
    setMovementError('');
    setMovementSuccess('');

    await recordMovement({
      item_id: Number(movementData.item_id),
      qty: Number(movementData.qty),
      direction: movementData.direction
    });

    setMovementSuccess('Stock movement recorded successfully!');

    setMovementData({
      item_id: '',
      qty: '',
      direction: 'IN'
    });

    await loadItems();
    await loadMovements();
    await loadLowStock();
  } catch (err) {
    setMovementError(err.message);
  } finally {
    setSavingMovement(false);
  }
}

async function loadMovements() {
  try {
    setLoadingMovements(true);
    setMovementHistoryError('');

    const data = await getMovements();
    setMovements(data);
  } catch (err) {
    setMovementHistoryError(err.message);
  } finally {
    setLoadingMovements(false);
  }
}
async function loadLowStock() {
  try {
    setLoadingLowStock(true);
    setLowStockError('');

    const data = await getLowStockItems();
    setLowStockData(data);
  } catch (err) {
    setLowStockError(err.message);
  } finally {
    setLoadingLowStock(false);
  }
}
const sortedItems = [...items].sort((a, b) => {
  let comparison;

  if (sortBy === 'stock' || sortBy === 'reorder_level') {
    comparison = Number(a[sortBy]) - Number(b[sortBy]);
  } else {
    comparison = String(a[sortBy]).localeCompare(
      String(b[sortBy])
    );
  }

  return sortDirection === 'asc'
    ? comparison
    : -comparison;
});

const totalPages = Math.max(
  1,
  Math.ceil(sortedItems.length / itemsPerPage)
);

const safeCurrentPage = Math.min(currentPage, totalPages);

const paginatedItems = sortedItems.slice(
  (safeCurrentPage - 1) * itemsPerPage,
  safeCurrentPage * itemsPerPage
);
async function handleLogin(e) {
  e.preventDefault();
  setAuthError('');

  const email = e.target.email.value;
  const password = e.target.password.value;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    setAuthError(error.message);
  }
}

async function handleLogout() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    setAuthError(error.message);
  }
}

if (authLoading) {
  return (
    <div style={{ padding: '30px', color: 'black' }}>
      Checking authentication...
    </div>
  );
}

if (!user) {
  return (
    <div className="login-container">
      <form className="login-form" onSubmit={handleLogin}>
        <h1>AgriStock</h1>
        <p>Storekeeper Login</p>

        <input
          name="email"
          type="email"
          placeholder="Email address"
          required
        />

        <input
          name="password"
          type="password"
          placeholder="Password"
          required
        />

        {authError && <p className="error">{authError}</p>}

        <button type="submit">Sign In</button>
      </form>
    </div>
  );
}

if (!userRole) {
  return (
    <div className="login-container">
      <h2>Access denied</h2>
      <p>Your account has no assigned inventory role.</p>
      <button onClick={handleLogout}>Sign Out</button>
    </div>
  );
}
  return (
    
    <div className="app">
      <header className="header">
        <div>
          <h1>AgriStock</h1>
          <p>Seed and Fertilizer Inventory Management</p>
        </div>
<div className="user-menu">
  <span className="role">{userRole}</span>
  <span>{user.email}</span>
  <button onClick={handleLogout}>Sign Out</button>
</div>
      
      </header>

      <main className="container">
        <h2>Dashboard</h2>
        <p className="subtitle">Inventory overview</p>
{selectedItem && (
  <section className="inventory-section">
    <button onClick={() => setSelectedItem(null)}>
      Back to Dashboard
    </button>

    <h2>{selectedItem.name}</h2>

    <p>Type: {selectedItem.type}</p>
    <p>Unit: {selectedItem.unit}</p>
    <p>Current Stock: {selectedItem.stock}</p>
    <p>Reorder Level: {selectedItem.reorder_level}</p>

    <p>
      Status: {
        Number(selectedItem.stock) <
        Number(selectedItem.reorder_level)
          ? 'Low Stock'
          : 'Normal'
      }
    </p>

    <h3>Movement History</h3>

    {movements.filter(
      movement => Number(movement.item_id) ===
        Number(selectedItem.id)
    ).length === 0 ? (
      <p>No movements recorded for this item.</p>
    ) : (
      <ul>
        {movements
          .filter(
            movement => Number(movement.item_id) ===
              Number(selectedItem.id)
          )
          .map(movement => (
            <li key={movement.id}>
              {movement.direction} – {movement.qty} {selectedItem.unit}
              {' '}({new Date(movement.move_date).toLocaleString()})
            </li>
          ))}
      </ul>
    )}
  </section>
)}
        <section className="stats">
          <div className="stat-card">
            <h3>Total Items</h3>
            <p>{totalItems}</p>
          </div>

          <div className="stat-card">
            <h3>Total Stock</h3>
            <p>{totalStock.toLocaleString()}</p>
          </div>

          <div className="stat-card warning">
            <h3>Low Stock Alerts</h3>
            <p>{lowStockItems.length}</p>
          </div>
        </section>

        <section className="inventory-section">
          <div className="section-heading">
            <h2>Inventory Items</h2>
            <button onClick={loadItems}>Refresh</button>
          </div>
          <div className="table-controls">
  <label>
    Sort by:

    <select
      value={sortBy}
      onChange={e => {
        setSortBy(e.target.value);
        setCurrentPage(1);
      }}
    >
      <option value="name">Name</option>
      <option value="type">Type</option>
      <option value="stock">Stock</option>
      <option value="reorder_level">Reorder Level</option>
    </select>
  </label>

  <label>
    Order:

    <select
      value={sortDirection}
      onChange={e => {
        setSortDirection(e.target.value);
        setCurrentPage(1);
      }}
    >
      <option value="asc">Ascending</option>
      <option value="desc">Descending</option>
    </select>
  </label>
</div>

          <button onClick={() => setShowForm(!showForm)}>
  {showForm ? 'Close Form' : '+ Add Item'}
</button>

{showForm && (
  <form className="item-form" onSubmit={handleAddItem}>
    <h3>Register New Inventory Item</h3>

    <input
      name="name"
      placeholder="Item name"
      value={formData.name}
      onChange={handleInputChange}
      required
    />

    <select
      name="type"
      value={formData.type}
      onChange={handleInputChange}
    >
      <option value="Seed">Seed</option>
      <option value="Fertilizer">Fertilizer</option>
    </select>

    <input
      name="unit"
      placeholder="Unit (kg, pack, bag)"
      value={formData.unit}
      onChange={handleInputChange}
      required
    />

    <input
      name="stock"
      type="number"
      min="0"
      step="0.01"
      placeholder="Opening stock"
      value={formData.stock}
      onChange={handleInputChange}
      required
    />

    <input
      name="reorder_level"
      type="number"
      min="0"
      step="0.01"
      placeholder="Reorder level"
      value={formData.reorder_level}
      onChange={handleInputChange}
      required
    />

    {formError && <p className="error">{formError}</p>}

    <button type="submit" disabled={saving}>
      {saving ? 'Saving...' : 'Save Item'}
    </button>
  </form>
  
)}
<hr />

<button onClick={() => setShowMovementForm(!showMovementForm)}>
  {showMovementForm ? 'Close Movement Form' : '+ Record Stock Movement'}
</button>

{showMovementForm && (
  <form className="item-form" onSubmit={handleRecordMovement}>
    <h3>Record Stock Movement</h3>

    <select
      name="item_id"
      value={movementData.item_id}
      onChange={handleMovementChange}
      required
    >
      <option value="">Select inventory item</option>

      {paginatedItems.map(item => (
        <option key={item.id} value={item.id}>
          {item.name} (Available: {item.stock} {item.unit})
        </option>
      ))}
    </select>

    <input
      name="qty"
      type="number"
      min="0.01"
      step="0.01"
      placeholder="Quantity"
      value={movementData.qty}
      onChange={handleMovementChange}
      required
    />

    <select
      name="direction"
      value={movementData.direction}
      onChange={handleMovementChange}
    >
      <option value="IN">Stock Received (IN)</option>
      <option value="OUT">Stock Issued (OUT)</option>
    </select>

    {movementError && (
      <p className="error">{movementError}</p>
    )}

    {movementSuccess && (
      <p className="success">{movementSuccess}</p>
    )}

    <button type="submit" disabled={savingMovement}>
      {savingMovement ? 'Recording...' : 'Record Movement'}
    </button>
  </form>
)}

          {loading && <p>Loading inventory...</p>}

          {error && <p className="error">{error}</p>}

          {!loading && !error && items.length === 0 && (
            <p>No inventory items found.</p>
          )}

          {!loading && !error && items.length > 0 && (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Unit</th>
                    <th>Stock</th>
                    <th>Reorder Level</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedItems.map(item => {
                    const isLow =
                      Number(item.stock) <
                      Number(item.reorder_level);

                    return (
                      <tr key={item.id}>
                        <td>
  <button
    className="item-link"
    onClick={() => setSelectedItem(item)}
  >
    {item.name}
  </button>
</td>
                        <td>{item.type}</td>
                        <td>{item.unit}</td>
                        <td>{item.stock}</td>
                        <td>{item.reorder_level}</td>
                        <td>
                          <span className={
                            isLow ? 'badge low' : 'badge normal'
                          }>
                            {isLow ? 'Low Stock' : 'Normal'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

        </section>
        <section className="inventory-section history-section">
  <h2>Low-Stock Analytics</h2>

  {loadingLowStock && <p>Loading low-stock data...</p>}

  {lowStockError && (
    <p className="error">{lowStockError}</p>
  )}

  {!loadingLowStock &&
    !lowStockError &&
    lowStockData.length === 0 && (
      <p>All inventory items have sufficient stock.</p>
    )}

  {!loadingLowStock &&
    !lowStockError &&
    lowStockData.length > 0 && (
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Type</th>
              <th>Available Stock</th>
              <th>Reorder Level</th>
              <th>Shortage</th>
            </tr>
          </thead>

          <tbody>
            {lowStockData.map(item => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{item.type}</td>
                <td>{item.stock} {item.unit}</td>
                <td>{item.reorder_level} {item.unit}</td>
                <td className="error">
                  {(Number(item.reorder_level) -
                    Number(item.stock)).toFixed(2)} {item.unit}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
</section>
        <section className="inventory-section history-section">
  <div className="section-heading">
    <h2>Stock Movement History</h2>

    <button onClick={loadMovements}>
      Refresh History
    </button>
  </div>

  {loadingMovements && <p>Loading movement history...</p>}

  {movementHistoryError && (
    <p className="error">{movementHistoryError}</p>
  )}

  {!loadingMovements &&
    !movementHistoryError &&
    movements.length === 0 && (
      <p>No stock movements recorded yet.</p>
    )}

  {!loadingMovements &&
    !movementHistoryError &&
    movements.length > 0 && (
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Item</th>
              <th>Type</th>
              <th>Quantity</th>
              <th>Direction</th>
            </tr>
          </thead>

          <tbody>
            {movements.map(movement => (
              <tr key={movement.id}>
                <td>
                  {new Date(movement.move_date).toLocaleString()}
                </td>

                <td>{movement.items?.name || 'Unknown item'}</td>

                <td>{movement.items?.type || '-'}</td>

                <td>
                  {movement.qty} {movement.items?.unit || ''}
                </td>

                <td>
                  <span className={
                    movement.direction === 'IN'
                      ? 'badge normal'
                      : 'badge low'
                  }>
                    {movement.direction === 'IN' ? 'Stock IN' : 'Stock OUT'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
    )}
    <div className="pagination">
  <button
    disabled={safeCurrentPage === 1}
    onClick={() => setCurrentPage(safeCurrentPage - 1)}
  >
    Previous
  </button>

  <span>
    Page {safeCurrentPage} of {totalPages}
  </span>

  <button
    disabled={safeCurrentPage === totalPages}
    onClick={() => setCurrentPage(safeCurrentPage + 1)}
  >
    Next
  </button>
</div>
    
</section>
      </main>
    </div>
  );
}

export default App;

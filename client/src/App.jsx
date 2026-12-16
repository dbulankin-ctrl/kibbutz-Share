import { useState, useEffect } from 'react';
import api from './api';

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user')));
  const [page, setPage] = useState('catalog');

  const [isRegister, setIsRegister] = useState(false);
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '', role: 'resident' });

  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [myRequests, setMyRequests] = useState([]);
  const [allRequests, setAllRequests] = useState([]);

  const [newItem, setNewItem] = useState({ name: '', category: 'כלי עבודה', description: '' });
  const [bookingItem, setBookingItem] = useState(null);
  const [dates, setDates] = useState({ startDate: '', endDate: '' });

  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (user) {
      fetchItems();
      if (user.role === 'admin') fetchAllRequests();
      else fetchMyRequests();
    }
  }, [user, search, category]);

  const fetchItems = async () => {
    const res = await api.get('/items', { params: { search, category } });
    setItems(res.data);
  };

  const fetchMyRequests = async () => {
    const res = await api.get('/requests/my');
    setMyRequests(res.data);
  };

  const fetchAllRequests = async () => {
    const res = await api.get('/requests');
    setAllRequests(res.data);
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const res = await api.post(endpoint, authForm);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setUser(res.data.user);
    } catch (err) {
      alert(err.response?.data?.message || 'שגיאת התחברות');
    }
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  const handleCreateItem = async (e) => {
    e.preventDefault();
    await api.post('/items', newItem);
    setNewItem({ name: '', category: 'כלי עבודה', description: '' });
    fetchItems();
    alert('הפריט נוסף בהצלחה');
  };

  const handleDeleteItem = async (id) => {
    await api.delete(`/items/${id}`);
    fetchItems();
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    if (dates.endDate < dates.startDate) {
      alert('תאריך החזרה חייב להיות אחרי תאריך ההתחלה');
      return;
    }
    try {
      await api.post('/requests', { itemId: bookingItem._id, ...dates });
      setBookingItem(null);
      setDates({ startDate: '', endDate: '' });
      fetchMyRequests();
      alert('הבקשה נשלחה לאישור מנהל המחסן');
    } catch (err) {
      alert(err.response?.data?.message || 'שגיאה בשליחת הבקשה');
    }
  };

  const handleStatusChange = async (id, status, isBroken = false) => {
    await api.patch(`/requests/${id}`, { status, isBroken });
    fetchAllRequests();
    fetchItems();
  };

  const handleRepairDone = async (itemId) => {
    await api.patch(`/items/${itemId}/repair-done`);
    fetchItems();
    alert('הפריט חזר מתיקון וזמין כעת להשאלה');
  };

  const isOverdue = (req) => {
    if (req.status !== 'approved') return false;
    const end = new Date(req.endDate);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return end < now;
  };

  const statusLabels = {
    pending: 'ממתין לאישור',
    approved: 'אושר',
    rejected: 'נדחה',
    returned: 'הוחזר',
  };

  const stats = {
    totalItems: items.length,
    borrowedItems: items.filter((i) => i.status === 'borrowed').length,
    pendingRequests: allRequests.filter((r) => r.status === 'pending').length,
    overdueRequests: allRequests.filter((r) => isOverdue(r)).length,
  };

  if (!user) {
    return (
      <div className="container" style={{ maxWidth: '400px', marginTop: '60px' }}>
        <h2>Kibbutz Share - {isRegister ? 'הרשמה' : 'התחברות'}</h2>
        <form onSubmit={handleAuth}>
          {isRegister && (
            <input
              placeholder="שם מלא"
              required
              value={authForm.name}
              onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
            />
          )}
          <input
            type="email"
            placeholder="אימייל"
            required
            value={authForm.email}
            onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
          />
          <input
            type="password"
            placeholder="סיסמה"
            required
            value={authForm.password}
            onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
          />
          {isRegister && (
            <select
              value={authForm.role}
              onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })}
            >
              <option value="resident">תושב</option>
              <option value="admin">מנהל מחסן</option>
            </select>
          )}
          <button type="submit" className="primary" style={{ width: '100%' }}>
            {isRegister ? 'צור חשבון' : 'היכנס'}
          </button>
        </form>
        <p
          style={{ cursor: 'pointer', color: '#2980b9', marginTop: '15px' }}
          onClick={() => setIsRegister(!isRegister)}
        >
          {isRegister ? 'כבר יש לך חשבון? להתחברות' : 'אין לך חשבון? להרשמה'}
        </p>
      </div>
    );
  }

  return (
    <div>
      <nav>
        <div>
          <strong>Kibbutz Share</strong> | שלום, {user.name} ({user.role === 'admin' ? 'מנהל מחסן' : 'תושב'})
        </div>
        <div>
          <button onClick={() => setPage('catalog')}>קטלוג ציוד</button>
          {user.role === 'resident' && (
            <button onClick={() => setPage('my-requests')}>הבקשות שלי</button>
          )}
          {user.role === 'admin' && (
            <button onClick={() => setPage('admin')}>ניהול מחסן</button>
          )}
          <button onClick={logout} style={{ borderColor: '#e74c3c', color: '#ff7675' }}>יציאה</button>
        </div>
      </nav>

      <div className="container">
        {page === 'catalog' && (
          <div>
            <h2>קטלוג ציוד המחסן</h2>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input
                placeholder="חיפוש לפי שם פריט..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">כל הקטגוריות</option>
                <option value="כלי עבודה">כלי עבודה</option>
                <option value="ציוד קמפינג">ציוד קמפינג</option>
                <option value="ריהוט לאירועים">ריהוט לאירועים</option>
              </select>
            </div>

            <div className="grid">
              {items.map((item) => (
                <div key={item._id} className="card">
                  <h3>{item.name}</h3>
                  <p><strong>קטגוריה:</strong> {item.category}</p>
                  <p>{item.description}</p>
                  <p>
                    <strong>סטטוס: </strong>
                    <span
                      style={{
                        color:
                          item.status === 'available'
                            ? 'green'
                            : item.status === 'maintenance'
                            ? '#e67e22'
                            : 'red',
                        fontWeight: 'bold',
                      }}
                    >
                      {item.status === 'available'
                        ? 'זמין'
                        : item.status === 'maintenance'
                        ? 'זמנית לא זמין (בתיקון)'
                        : 'מושאל'}
                    </span>
                  </p>

                  {user.role === 'resident' && item.status === 'available' && bookingItem?._id !== item._id && (
                    <button
                      className="primary"
                      onClick={() => {
                        setBookingItem(item);
                        setDates({ startDate: '', endDate: '' });
                      }}
                    >
                      השאל פריט
                    </button>
                  )}

                  {bookingItem?._id === item._id && (
                    <form
                      onSubmit={handleCreateRequest}
                      style={{
                        marginTop: '15px',
                        padding: '12px',
                        background: '#eafaf1',
                        borderRadius: '8px',
                        border: '1px solid #2ecc71',
                      }}
                    >
                      <h4>הזמנת פריט: {item.name}</h4>
                      <label>תאריך התחלה:</label>
                      <input
                        type="date"
                        required
                        min={todayStr}
                        value={dates.startDate}
                        onChange={(e) => setDates({ ...dates, startDate: e.target.value })}
                      />
                      <label>תאריך החזרה:</label>
                      <input
                        type="date"
                        required
                        min={dates.startDate || todayStr}
                        value={dates.endDate}
                        onChange={(e) => setDates({ ...dates, endDate: e.target.value })}
                      />
                      <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                        <button type="submit" className="primary">שלח בקשה</button>
                        <button type="button" onClick={() => setBookingItem(null)}>ביטול</button>
                      </div>
                    </form>
                  )}

                  {user.role === 'admin' && (
                    <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                      {item.status === 'maintenance' && (
                        <button className="primary" onClick={() => handleRepairDone(item._id)}>
                          החזר מתיקון (זמין)
                        </button>
                      )}
                      <button className="danger" onClick={() => handleDeleteItem(item._id)}>מחק</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {page === 'my-requests' && (
          <div>
            <h2>הבקשות שלי</h2>
            <table>
              <thead>
                <tr>
                  <th>פריט</th>
                  <th>מתאריך</th>
                  <th>עד תאריך</th>
                  <th>סטטוס</th>
                </tr>
              </thead>
              <tbody>
                {myRequests.map((req) => (
                  <tr key={req._id} className={isOverdue(req) ? 'overdue-row' : ''}>
                    <td>{req.item?.name || 'פריט הוסר'}</td>
                    <td>{new Date(req.startDate).toLocaleDateString('he-IL')}</td>
                    <td>{new Date(req.endDate).toLocaleDateString('he-IL')}</td>
                    <td>
                      {statusLabels[req.status]}
                      {isOverdue(req) && <span className="badge-overdue">באיחור!</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {page === 'admin' && (
          <div>
            <div className="stats-grid">
              <div className="stat-card">
                <h3>{stats.totalItems}</h3>
                <p>סה״כ ציוד במחסן</p>
              </div>
              <div className="stat-card" style={{ borderColor: '#2980b9' }}>
                <h3>{stats.borrowedItems}</h3>
                <p>ציוד מושאל כרגע</p>
              </div>
              <div className="stat-card" style={{ borderColor: '#f39c12' }}>
                <h3>{stats.pendingRequests}</h3>
                <p>בקשות ממתינות</p>
              </div>
              <div className="stat-card" style={{ borderColor: '#c0392b' }}>
                <h3 style={{ color: stats.overdueRequests > 0 ? '#c0392b' : '#2c3e50' }}>
                  {stats.overdueRequests}
                </h3>
                <p>החזרות באיחור</p>
              </div>
            </div>

            <h2>הוספת ציוד חדש למחסן</h2>
            <form onSubmit={handleCreateItem} className="card">
              <input
                placeholder="שם הפריט (לדוגמה: מקדחה, אוהל)"
                required
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              />
              <select
                value={newItem.category}
                onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
              >
                <option value="כלי עבודה">כלי עבודה</option>
                <option value="ציוד קמפינג">ציוד קמפינג</option>
                <option value="ריהוט לאירועים">ריהוט לאירועים</option>
              </select>
              <input
                placeholder="תיאור קצר"
                value={newItem.description}
                onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
              />
              <button type="submit" className="primary">הוסף למלאי</button>
            </form>

            <h2 style={{ marginTop: '30px' }}>ניהול בקשות השאלה</h2>
            <table>
              <thead>
                <tr>
                  <th>תושב</th>
                  <th>פריט</th>
                  <th>תאריכים</th>
                  <th>סטטוס</th>
                  <th>פעולות</th>
                </tr>
              </thead>
              <tbody>
                {allRequests.map((req) => (
                  <tr key={req._id} className={isOverdue(req) ? 'overdue-row' : ''}>
                    <td>{req.user?.name}</td>
                    <td>{req.item?.name || 'פריט הוסר'}</td>
                    <td>
                      {new Date(req.startDate).toLocaleDateString('he-IL')} -{' '}
                      {new Date(req.endDate).toLocaleDateString('he-IL')}
                    </td>
                    <td>
                      {statusLabels[req.status]}
                      {isOverdue(req) && <span className="badge-overdue">באיחור!</span>}
                    </td>
                    <td>
                      {req.status === 'pending' && (
                        <>
                          <button className="primary" onClick={() => handleStatusChange(req._id, 'approved')}>אשר</button>{' '}
                          <button className="danger" onClick={() => handleStatusChange(req._id, 'rejected')}>דחה</button>
                        </>
                      )}
                      {req.status === 'approved' && (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button className="primary" onClick={() => handleStatusChange(req._id, 'returned', false)}>
                            סמן כהוחזר
                          </button>
                          <button
                            className="danger"
                            style={{ backgroundColor: '#e67e22' }}
                            onClick={() => handleStatusChange(req._id, 'returned', true)}
                          >
                            הוחזר תקול (שלח לתיקון)
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
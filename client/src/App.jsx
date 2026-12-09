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

  const handleStatusChange = async (id, status) => {
    await api.patch(`/requests/${id}`, { status });
    fetchAllRequests();
    fetchItems();
  };

  const statusLabels = {
    pending: 'ממתין לאישור',
    approved: 'אושר',
    rejected: 'נדחה',
    returned: 'הוחזר',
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

            {bookingItem && (
              <form onSubmit={handleCreateRequest} className="card" style={{ marginTop: '15px', background: '#eafaf1' }}>
                <h4>הזמנת פריט: {bookingItem.name}</h4>
                <label>תאריך התחלה:</label>
                <input type="date" required value={dates.startDate} onChange={(e) => setDates({ ...dates, startDate: e.target.value })} />
                <label>תאריך החזרה:</label>
                <input type="date" required value={dates.endDate} onChange={(e) => setDates({ ...dates, endDate: e.target.value })} />
                <button type="submit" className="primary">שלח בקשה</button>
                <button type="button" onClick={() => setBookingItem(null)} style={{ marginRight: '10px' }}>ביטול</button>
              </form>
            )}

            <div className="grid">
              {items.map((item) => (
                <div key={item._id} className="card">
                  <h3>{item.name}</h3>
                  <p><strong>קטגוריה:</strong> {item.category}</p>
                  <p>{item.description}</p>
                  <p>
                    <strong>סטטוס: </strong>
                    <span style={{ color: item.status === 'available' ? 'green' : 'red' }}>
                      {item.status === 'available' ? 'זמין' : 'מושאל'}
                    </span>
                  </p>
                  {user.role === 'resident' && item.status === 'available' && (
                    <button className="primary" onClick={() => setBookingItem(item)}>השאל פריט</button>
                  )}
                  {user.role === 'admin' && (
                    <button className="danger" onClick={() => handleDeleteItem(item._id)}>מחק</button>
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
                  <tr key={req._id}>
                    <td>{req.item?.name || 'פריט הוסר'}</td>
                    <td>{new Date(req.startDate).toLocaleDateString('he-IL')}</td>
                    <td>{new Date(req.endDate).toLocaleDateString('he-IL')}</td>
                    <td>{statusLabels[req.status]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {page === 'admin' && (
          <div>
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
                  <tr key={req._id}>
                    <td>{req.user?.name}</td>
                    <td>{req.item?.name || 'פריט הוסר'}</td>
                    <td>
                      {new Date(req.startDate).toLocaleDateString('he-IL')} -{' '}
                      {new Date(req.endDate).toLocaleDateString('he-IL')}
                    </td>
                    <td>{statusLabels[req.status]}</td>
                    <td>
                      {req.status === 'pending' && (
                        <>
                          <button className="primary" onClick={() => handleStatusChange(req._id, 'approved')}>אשר</button>{' '}
                          <button className="danger" onClick={() => handleStatusChange(req._id, 'rejected')}>דחה</button>
                        </>
                      )}
                      {req.status === 'approved' && (
                        <button className="primary" onClick={() => handleStatusChange(req._id, 'returned')}>סמן כהוחזר</button>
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
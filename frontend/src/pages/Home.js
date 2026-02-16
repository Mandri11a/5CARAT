import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Home.css';

const heroImages = [
  "https://images.unsplash.com/photo-1600891964599-f61ba0e24092",
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5",
  "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe"
];



function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [currentImage, setCurrentImage] = useState(0);
  const dropdownRef = useRef(null);

  useEffect(() => {
    // Load user if logged in
    const userData = localStorage.getItem('user');
    if (userData) setUser(JSON.parse(userData));

    // Close dropdown on outside click
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    // HERO IMAGE SWIPE
    const interval = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % heroImages.length);
    }, 5000); // change image every 5s

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      clearInterval(interval);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  };

  const handleProfile = () => {
    navigate('/profile');
    setDropdownOpen(false);
  };

  return (
    <div className="home-container">
      {/* Navbar */}
      <nav className="navbar">
  <div className="navbar-brand">
    <img
      src="https://tse2.mm.bing.net/th/id/OIP.nNouhP88L_-rHvEUor5cKQHaHa?rs=1&pid=ImgDetMain&o=7&rm=3"
      alt="Andys & Caturra Logo"
      className="navbar-logo"
    />
    <span className="brand-name">Andys & Caturra</span>
  </div>

  <div className="nav-menu">
    {user ? (
      <div className="user-menu" ref={dropdownRef}>
        <button
          className="user-toggle"
          onClick={() => setDropdownOpen(!dropdownOpen)}
        >
          <span className="user-greeting">Hi, {user.username}</span>
          <span className="dropdown-arrow">▼</span>
        </button>

        {dropdownOpen && (
          <div className="dropdown-menu">
            <div className="dropdown-header">
              <strong>{user.username}</strong>
              <small>{user.email}</small>
              <small className="role-badge">{user.role}</small>
            </div>

            <button onClick={handleProfile} className="dropdown-item">
              👤 My Profile & Settings
            </button>

            {user.role === 'admin' && (
              <button
                onClick={() => navigate('/admin')}
                className="dropdown-item admin"
              >
                👑 Admin Dashboard
              </button>
            )}

            <button onClick={handleLogout} className="dropdown-item logout">
              🚪 Logout
            </button>
          </div>
        )}
      </div>
    ) : (
      <div className="auth-buttons">
        <Link to="/login" className="btn-primary">Login</Link>
        <Link to="/register" className="btn-secondary">Register</Link>
      </div>
    )}
  </div>
</nav>


      {/* Hero Section (DESIGN SAME, IMAGE ONLY SWIPES) */}
      <section className="hero">
        <div
          className="hero-bg"
          style={{ backgroundImage: `url(${heroImages[currentImage]})` }}
        ></div>

        <div className="hero-text">
        <h1>Home of Flavorful Chicken Classics</h1>
<p>
  Andy’s & Caturra is known for its signature chicken dishes served in a variety
  of rich and savory flavors, alongside comforting desserts and refreshing drinks.
  The taste you grew up loving still the same, still unforgettable.
</p>


          <div className="cta-buttons">
  <Link to="/menu" className="btn-primary">View Menu</Link>
  <Link to="/aboutus" className="btn-secondary">About Us</Link>
</div>

        </div>
      </section>

      <section className="menu-preview">
  <h2>Customer Favorites</h2>

  <div className="menu-slider">
  <div className="menu-track">
    {/* SET 1 */}
    <div className="menu-card">
      <img src="https://images.unsplash.com/photo-1600891964599-f61ba0e24092" alt="Dish"/>
      <h3>Signature Pasta</h3>
      <p>Rich, creamy, and comforting.</p>
    </div>

    <div className="menu-card">
      <img src="https://images.unsplash.com/photo-1525755662778-989d0524087e" alt="Dish"/>
      <h3>Classic Burger</h3>
      <p>Juicy and perfectly grilled.</p>
    </div>

    <div className="menu-card">
      <img src="https://images.unsplash.com/photo-1511920170033-f8396924c348" alt="Dish"/>
      <h3>Caturra Coffee</h3>
      <p>Bold flavor, smooth finish.</p>
    </div>

    <div className="menu-card">
      <img src="https://images.unsplash.com/photo-1551024601-bec78aea704b" alt="Dish"/>
      <h3>Classic Dessert</h3>
      <p>Sweet comfort in every bite.</p>
    </div>

    {/* SET 2 – EXACT DUPLICATE */}
    <div className="menu-card">
      <img src="https://images.unsplash.com/photo-1600891964599-f61ba0e24092" alt="Dish"/>
      <h3>Signature Pasta</h3>
      <p>Rich, creamy, and comforting.</p>
    </div>

    <div className="menu-card">
      <img src="https://images.unsplash.com/photo-1525755662778-989d0524087e" alt="Dish"/>
      <h3>Classic Burger</h3>
      <p>Juicy and perfectly grilled.</p>
    </div>

    <div className="menu-card">
      <img src="https://images.unsplash.com/photo-1511920170033-f8396924c348" alt="Dish"/>
      <h3>Caturra Coffee</h3>
      <p>Bold flavor, smooth finish.</p>
    </div>

    <div className="menu-card">
      <img src="https://images.unsplash.com/photo-1551024601-bec78aea704b" alt="Dish"/>
      <h3>Classic Dessert</h3>
      <p>Sweet comfort in every bite.</p>
    </div>
  </div>
</div>
</section>

<section className="customer-quote">
<blockquote>
  “The chicken still tastes the same after all these years.  
  One bite and the memories come back.”
</blockquote>
<span>— A Long-Time Customer</span>

</section>

      {/* Quick Stats */}
      {user && (
        <div className="quick-stats">
          <div className="stat-card">
            <h3>Profile Status</h3>
            <p>Complete your profile to unlock all features</p>
            <button onClick={handleProfile} className="btn-primary">
              Go to Profile
            </button>
          </div>

          <div className="stat-card">
            <h3>Account Type</h3>
            <p>{user.role === 'admin' ? 'Administrator' : 'Standard User'}</p>
          </div>
        </div>
      )}

      

<section className="location-section">
  <div className="location-content">
    <div className="location-text">

      
      <h2>Visit Andy’s & Caturra’s</h2>
      <p>
  A familiar place known for flavorful chicken meals that never change.
  Perfect for barkada hangouts, family meals, and comfort food cravings.
</p>

<div className="location-details">
  <p>📍 <strong>878 Vicente G Cruz St, Barangay 452, Sampaloc, Manila, Metro Manila, Philippines</strong></p>
  <p>🕒 <strong>Every Monday - Friday: 11:00 AM – 09:00 PM</strong></p>
  <p>📞 <strong>0998 994 8933</strong></p>

  {/* Facebook Link */}
  <a 
    href="https://www.facebook.com/andyschickenandpasta"
    className="social-follow"
    target="_blank"
    rel="noopener noreferrer"
  >
    <svg className="fb-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.675 0h-21.35C.597 0 0 .597 0 1.326v21.348C0 23.403.597 24 1.326 24h11.495v-9.294H9.691V11.01h3.13V8.413c0-3.1 1.894-4.788 4.66-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.796.715-1.796 1.763v2.313h3.587l-.467 3.696h-3.12V24h6.116C23.403 24 24 23.403 24 22.674V1.326C24 .597 23.403 0 22.675 0z"/>
    </svg>
    Follow us on Facebook
  </a>
</div>

      <a
        href="https://www.bing.com/maps/search?FORM=HDRSC6&q=859+Vicente+Cruz+St%2C+Manila%2C+Metro+Manila%2C+Philippines&cp=14.611202%7E120.995467&lvl=16&style=r"
        target="_blank"
        rel="noreferrer"
        className="btn-primary"
      >
        View on Map
      </a>
    </div>

    <div className="ambience-strip">
      <img src="https://images.unsplash.com/photo-1552566626-52f8b828add9" alt="Ambience" />
      <img src="https://images.unsplash.com/photo-1528605248644-14dd04022da1" alt="Ambience" />
      <img src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4" alt="Ambience" />
      <img src="https://images.unsplash.com/photo-1504674900247-0877df9cc836" alt="Ambience" />
    </div>
  </div>
</section>



      <footer>
      <p>© 2025 Andy’s & Caturra’s — Good food. Familiar flavors. All rights reserved.</p>
      </footer>
    </div>
  );
}



export default Home;

// Main application script for Evolution Gadget

// DOM Elements
const heroSection = document.querySelector('.hero');
const productCards = document.querySelectorAll('.product-card');
const darkModeToggle = document.getElementById('dark-mode-toggle');
const languageToggle = document.getElementById('language-toggle');

// Sample product data
const products = [
  {
    id: 1,
    name: "AirPods Pro",
    category: "Headphones",
    brand: "Apple",
    price: 249.99,
    originalPrice: 299.99,
    badge: "New",
    image: "https://images.unsplash.com/photo-1583394838336-acd977736f90?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=400&q=80"
  },
  {
    id: 2,
    name: "Samsung Fast Charger",
    category: "Chargers",
    brand: "Samsung",
    price: 29.99,
    originalPrice: 39.99,
    badge: "Sale",
    image: "https://images.unsplash.com/photo-1606220588911-4a9b7d0c7cb6?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=400&q=80"
  },
  {
    id: 3,
    name: "Anker Power Bank",
    category: "Accessories",
    brand: "Anker",
    price: 39.99,
    originalPrice: 49.99,
    badge: "Hot",
    image: "https://images.unsplash.com/photo-1602080858428-57174f943117?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=400&q=80"
  },
  {
    id: 4,
    name: "Baseus Wireless Charger",
    category: "Chargers",
    brand: "Baseus",
    price: 24.99,
    originalPrice: 34.99,
    badge: "Sale",
    image: "https://images.unsplash.com/photo-1602080858428-57174f943117?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=400&q=80"
  },
  {
    id: 5,
    name: "Sony Noise Cancelling Headphones",
    category: "Headphones",
    brand: "Sony",
    price: 199.99,
    originalPrice: 249.99,
    badge: "New",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=400&q=80"
  },
  {
    id: 6,
    name: "iPhone 14 Lightning Cable",
    category: "Cables",
    brand: "Apple",
    price: 19.99,
    originalPrice: 29.99,
    badge: "Best",
    image: "https://images.unsplash.com/photo-1606220588911-4a9b7d0c7cb6?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=400&q=80"
  }
];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
  // Create floating products
  createFloatingProducts();
  
  // Set up scroll animations
  setupScrollAnimations();
  
  // Render products
  renderProducts();
  
  // Set up event listeners
  setupEventListeners();
  
  // Check for saved theme
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    if (darkModeToggle) {
      const icon = darkModeToggle.querySelector('i');
      icon.className = 'fas fa-sun';
    }
  }
});

// Create floating products for hero section
function createFloatingProducts() {
  const floatingContainer = document.querySelector('.floating-products');
  const products = ['🎧', '🔌', '🔋', '📱', '💻', '⌚'];
  
  products.forEach((product, index) => {
    const floatingElement = document.createElement('div');
    floatingElement.classList.add('floating-product');
    floatingElement.textContent = product;
    floatingElement.style.fontSize = '30px';
    floatingContainer.appendChild(floatingElement);
  });
}

// Set up scroll animations
function setupScrollAnimations() {
  // Observe product cards for fade-in effect
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.1 });
  
  productCards.forEach(card => {
    observer.observe(card);
  });
}

// Render products
function renderProducts() {
  const productsGrid = document.querySelector('.products-grid');
  
  if (!productsGrid) return;
  
  productsGrid.innerHTML = '';
  
  products.forEach((product, index) => {
    const productCard = document.createElement('div');
    productCard.classList.add('product-card');
    productCard.style.animationDelay = `${index * 0.1}s`;
    
    productCard.innerHTML = `
      ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ''}
      <img src="${product.image}" alt="${product.name}" class="product-image">
      <div class="product-info">
        <div class="product-category">${product.category} • ${product.brand}</div>
        <h3 class="product-title">${product.name}</h3>
        <div class="product-price">
          <span class="current-price">$${product.price.toFixed(2)}</span>
          ${product.originalPrice > product.price ? `<span class="original-price">$${product.originalPrice.toFixed(2)}</span>` : ''}
        </div>
        <div class="product-actions">
          <button class="action-btn wishlist-btn">♡</button>
          <button class="action-btn quick-view-btn">👁</button>
          <button class="add-to-cart">Add to Cart</button>
        </div>
      </div>
    `;
    
    productsGrid.appendChild(productCard);
  });
}

// Set up event listeners
function setupEventListeners() {
  // Dark mode toggle
  if (darkModeToggle) {
    darkModeToggle.addEventListener('click', toggleDarkMode);
  }
  
  // Language toggle
  if (languageToggle) {
    languageToggle.addEventListener('click', toggleLanguage);
  }
  
  // Add to cart buttons
  document.addEventListener('click', function(e) {
    if (e.target.classList.contains('add-to-cart')) {
      addToCart(e.target);
    }
    
    if (e.target.classList.contains('wishlist-btn')) {
      toggleWishlist(e.target);
    }
    
    if (e.target.classList.contains('quick-view-btn')) {
      showQuickView(e.target);
    }
  });
  
  // Search functionality
  const searchToggle = document.getElementById('search-toggle');
  if (searchToggle) {
    searchToggle.addEventListener('click', function() {
      alert('Search functionality would be implemented here');
    });
  }
}

// Toggle dark mode
function toggleDarkMode() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);
  
  // Update icon
  const icon = darkModeToggle.querySelector('i');
  if (newTheme === 'dark') {
    icon.className = 'fas fa-sun';
  } else {
    icon.className = 'fas fa-moon';
  }
}

// Toggle language
function toggleLanguage() {
  // This would switch between Bangla and English
  // Implementation would depend on how content is stored
  alert('ভাষা পরিবর্তন! In a full implementation, this would switch between Bangla and English.');
}

// Add to cart functionality
function addToCart(button) {
  // Visual feedback
  const originalText = button.textContent;
  button.textContent = 'Added!';
  button.style.background = '#00b894';
  
  setTimeout(() => {
    button.textContent = originalText;
    button.style.background = '';
  }, 2000);
  
  // In a real app, this would add the item to a cart state
  console.log('Added to cart');
  
  // Show notification
  showNotification('Item added to cart successfully!');
}

// Toggle wishlist
function toggleWishlist(button) {
  if (button.textContent === '♡') {
    button.textContent = '❤';
    button.style.color = '#ff7675';
    showNotification('Added to wishlist!');
  } else {
    button.textContent = '♡';
    button.style.color = '';
    showNotification('Removed from wishlist!');
  }
}

// Quick view functionality
function showQuickView(button) {
  const productCard = button.closest('.product-card');
  const productName = productCard.querySelector('.product-title').textContent;
  alert(`Quick view for ${productName}\nIn a full implementation, this would show a modal with product details.`);
}

// Show notification
function showNotification(message) {
  // Create notification element
  const notification = document.createElement('div');
  notification.textContent = message;
  notification.style.position = 'fixed';
  notification.style.bottom = '20px';
  notification.style.right = '20px';
  notification.style.backgroundColor = '#00b894';
  notification.style.color = 'white';
  notification.style.padding = '15px 20px';
  notification.style.borderRadius = '5px';
  notification.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
  notification.style.zIndex = '9999';
  notification.style.transform = 'translateY(100px)';
  notification.style.opacity = '0';
  notification.style.transition = 'all 0.3s ease';
  
  document.body.appendChild(notification);
  
  // Animate in
  setTimeout(() => {
    notification.style.transform = 'translateY(0)';
    notification.style.opacity = '1';
  }, 10);
  
  // Remove after delay
  setTimeout(() => {
    notification.style.transform = 'translateY(100px)';
    notification.style.opacity = '0';
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 300);
  }, 3000);
}

// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    e.preventDefault();
    
    const targetId = this.getAttribute('href');
    if (targetId === '#') return;
    
    const targetElement = document.querySelector(targetId);
    if (targetElement) {
      window.scrollTo({
        top: targetElement.offsetTop - 80,
        behavior: 'smooth'
      });
    }
  });
});
// Cart functionality for Evolution Gadget

class ShoppingCart {
  constructor() {
    this.items = [];
    this.cartElement = document.querySelector('.cart');
    this.cartCountElement = document.querySelector('.cart-count');
    this.cartTotalElement = document.querySelector('.cart-total');
    this.cartItemsElement = document.querySelector('.cart-items');
    
    // Load cart from localStorage
    this.loadCart();
    this.render();
  }
  
  // Add item to cart
  addItem(product) {
    const existingItem = this.items.find(item => item.id === product.id);
    
    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      this.items.push({
        ...product,
        quantity: 1
      });
    }
    
    this.saveCart();
    this.render();
    this.showNotification(`${product.name} added to cart!`);
  }
  
  // Remove item from cart
  removeItem(productId) {
    this.items = this.items.filter(item => item.id !== productId);
    this.saveCart();
    this.render();
  }
  
  // Update item quantity
  updateQuantity(productId, quantity) {
    const item = this.items.find(item => item.id === productId);
    
    if (item) {
      if (quantity <= 0) {
        this.removeItem(productId);
      } else {
        item.quantity = quantity;
        this.saveCart();
        this.render();
      }
    }
  }
  
  // Get cart total
  getTotal() {
    return this.items.reduce((total, item) => {
      return total + (item.price * item.quantity);
    }, 0);
  }
  
  // Get item count
  getItemCount() {
    return this.items.reduce((count, item) => {
      return count + item.quantity;
    }, 0);
  }
  
  // Save cart to localStorage
  saveCart() {
    localStorage.setItem('evolutionGadgetCart', JSON.stringify(this.items));
  }
  
  // Load cart from localStorage
  loadCart() {
    const savedCart = localStorage.getItem('evolutionGadgetCart');
    if (savedCart) {
      this.items = JSON.parse(savedCart);
    }
  }
  
  // Render cart
  render() {
    if (this.cartCountElement) {
      this.cartCountElement.textContent = this.getItemCount();
    }
    
    if (this.cartItemsElement) {
      this.cartItemsElement.innerHTML = '';
      
      this.items.forEach(item => {
        const cartItemElement = document.createElement('div');
        cartItemElement.className = 'cart-item';
        cartItemElement.innerHTML = `
          <div class="cart-item-image">
            <img src="${item.image}" alt="${item.name}">
          </div>
          <div class="cart-item-details">
            <h4>${item.name}</h4>
            <p>$${item.price.toFixed(2)} × ${item.quantity}</p>
          </div>
          <div class="cart-item-actions">
            <button class="quantity-btn decrease" data-id="${item.id}">-</button>
            <span class="quantity">${item.quantity}</span>
            <button class="quantity-btn increase" data-id="${item.id}">+</button>
            <button class="remove-btn" data-id="${item.id}">✕</button>
          </div>
        `;
        
        this.cartItemsElement.appendChild(cartItemElement);
      });
    }
    
    if (this.cartTotalElement) {
      this.cartTotalElement.textContent = `$${this.getTotal().toFixed(2)}`;
    }
  }
  
  // Show notification
  showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'cart-notification';
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.classList.add('show');
    }, 10);
    
    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => {
        document.body.removeChild(notification);
      }, 300);
    }, 3000);
  }
  
  // Toggle cart visibility
  toggleCart() {
    if (this.cartElement) {
      this.cartElement.classList.toggle('open');
    }
  }
}

// Initialize cart when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  const cart = new ShoppingCart();
  
  // Add to cart buttons
  document.addEventListener('click', function(e) {
    if (e.target.classList.contains('add-to-cart')) {
      // In a real implementation, we would get product data from the button
      // For now, we'll use sample data
      const sampleProduct = {
        id: Date.now(),
        name: "Sample Product",
        price: 29.99,
        image: "https://images.unsplash.com/photo-1606220588911-4a9b7d0c7cb6?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=400&q=80"
      };
      
      cart.addItem(sampleProduct);
    }
    
    // Cart toggle
    if (e.target.closest('.cart-toggle')) {
      cart.toggleCart();
    }
    
    // Close cart when clicking outside
    if (e.target.classList.contains('cart')) {
      cart.toggleCart();
    }
    
    // Quantity buttons
    if (e.target.classList.contains('quantity-btn')) {
      const productId = parseInt(e.target.dataset.id);
      const currentQuantity = parseInt(e.target.parentElement.querySelector('.quantity').textContent);
      
      if (e.target.classList.contains('increase')) {
        cart.updateQuantity(productId, currentQuantity + 1);
      } else if (e.target.classList.contains('decrease')) {
        cart.updateQuantity(productId, currentQuantity - 1);
      }
    }
    
    // Remove button
    if (e.target.classList.contains('remove-btn')) {
      const productId = parseInt(e.target.dataset.id);
      cart.removeItem(productId);
    }
  });
});
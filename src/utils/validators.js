// src/utils/validators.js

export const validateLoginForm = (employeeId, password) => {
  const errors = {};

  if (!employeeId || employeeId.trim() === '') {
    errors.employeeId = 'Employee ID is required';
  }

  if (!password || password.trim() === '') {
    errors.password = 'Password is required';
  } else if (password.length < 4) {
    errors.password = 'Password must be at least 4 characters';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateCustomerForm = (customer) => {
  const errors = {};

  if (!customer.full_name || customer.full_name.trim() === '') {
    errors.full_name = 'Customer name is required';
  }

  if (!customer.mobile_number || customer.mobile_number.trim() === '') {
    errors.mobile_number = 'Mobile number is required';
  } else {
    const phoneRegex = /^(?:\+94|0)?[0-9]{9,10}$/;
    if (!phoneRegex.test(customer.mobile_number.replace(/[\s-]/g, ''))) {
      errors.mobile_number = 'Invalid phone number';
    }
  }

  if (customer.nic_number && customer.nic_number.trim() !== '') {
    const oldNic = /^[0-9]{9}[vVxX]$/;
    const newNic = /^[0-9]{12}$/;
    if (!oldNic.test(customer.nic_number) && !newNic.test(customer.nic_number)) {
      errors.nic_number = 'Invalid NIC number';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateReceiptForm = (receipt) => {
  const errors = {};

  if (!receipt.amount || receipt.amount <= 0) {
    errors.amount = 'Valid amount is required';
  }

  if (!receipt.payment_method) {
    errors.payment_method = 'Payment method is required';
  }

  if (!receipt.receipt_image) {
    errors.receipt_image = 'Receipt image is required';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};
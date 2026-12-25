// src/hooks/usePrinter.js

import { useState, useCallback, useEffect } from 'react';
import {
  printInvoiceReceipt,
  printTestReceipt as testPrintService,
  getPrinterConfig,
  savePrinterConfig,
  openBluetoothSettings,
  DEFAULT_PRINTER_CONFIG,
} from '../services/printerService';

export const usePrinter = () => {
  const [isPrinting, setIsPrinting] = useState(false);
  const [printerConfig, setPrinterConfig] = useState(DEFAULT_PRINTER_CONFIG);
  const [loadingConfig, setLoadingConfig] = useState(true);

  const loadConfig = useCallback(async () => {
    try {
      setLoadingConfig(true);
      const cfg = await getPrinterConfig();
      setPrinterConfig(cfg);
      return cfg;
    } catch (err) {
      console.warn('Failed to load printer settings:', err);
    } finally {
      setLoadingConfig(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const printInvoice = useCallback(async (invoice) => {
    if (!invoice) {
      throw new Error('No invoice data provided to print');
    }
    try {
      setIsPrinting(true);
      const res = await printInvoiceReceipt(invoice);
      return res;
    } catch (error) {
      console.error('Print invoice error:', error);
      throw error;
    } finally {
      setIsPrinting(false);
    }
  }, []);

  const printTest = useCallback(async () => {
    try {
      setIsPrinting(true);
      const res = await testPrintService();
      return res;
    } catch (error) {
      console.error('Test print error:', error);
      throw error;
    } finally {
      setIsPrinting(false);
    }
  }, []);

  const saveConfig = useCallback(async (newConfig) => {
    await savePrinterConfig(newConfig);
    setPrinterConfig((prev) => ({ ...prev, ...newConfig }));
  }, []);

  return {
    printInvoice,
    printTestReceipt: printTest,
    openBluetooth: openBluetoothSettings,
    printerConfig,
    saveConfig,
    loadConfig,
    isPrinting,
    loadingConfig,
  };
};

// src/context/CoinsContext.js
import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../config/supabase';

const CoinsContext = createContext();

export const useCoins = () => {
  const context = useContext(CoinsContext);
  if (!context) {
    throw new Error('useCoins debe ser usado dentro de un CoinsProvider');
  }
  return context;
};

export const CoinsProvider = ({ children }) => {
  const [manekiCoins, setManekiCoins] = useState(10000);
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Cargar datos guardados al iniciar
  useEffect(() => {
    loadCoinsData();
  }, []);

  const loadCoinsData = async () => {
    try {
      setIsLoading(true);
      
      // Verificar si hay usuario autenticado
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        // Cargar desde Supabase
        await loadFromSupabase(user.id);
      } else {
        // Cargar desde AsyncStorage (modo offline/guest)
        await loadFromAsyncStorage();
      }
    } catch (error) {
      console.log('Error cargando datos de fichas:', error);
      // Fallback a AsyncStorage
      await loadFromAsyncStorage();
    } finally {
      setIsLoading(false);
    }
  };

  const loadFromSupabase = async (userId) => {
    try {
      // Cargar monedas del usuario
      const { data: userData, error: userError } = await supabase
        .from('usuarios')
        .select('maneki_coins')
        .eq('id', userId)
        .single();

      if (userError) throw userError;

      if (userData) {
        setManekiCoins(userData.maneki_coins || 10000);
      }

      // Cargar transacciones recientes
      const { data: transactionsData, error: transactionsError } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (!transactionsError && transactionsData) {
        const formattedTransactions = transactionsData.map(transaction => ({
          id: transaction.id,
          amount: transaction.amount,
          type: transaction.type,
          description: transaction.description,
          date: transaction.created_at,
          balance: 0,
          user_dest: transaction.user_dest
        }));
        setTransactions(formattedTransactions);
      }
    } catch (error) {
      console.log('Error cargando desde Supabase:', error);
      throw error;
    }
  };

  const loadFromAsyncStorage = async () => {
    try {
      const [savedCoins, savedTransactions] = await Promise.all([
        AsyncStorage.getItem('manekiCoins'),
        AsyncStorage.getItem('coinTransactions')
      ]);
      
      if (savedCoins) {
        setManekiCoins(parseInt(savedCoins));
      }
      if (savedTransactions) {
        setTransactions(JSON.parse(savedTransactions));
      }
    } catch (error) {
      console.log('Error cargando desde AsyncStorage:', error);
    }
  };

  const saveCoinsData = async (coins, newTransactions) => {
    try {
      // Guardar localmente
      await Promise.all([
        AsyncStorage.setItem('manekiCoins', coins.toString()),
        AsyncStorage.setItem('coinTransactions', JSON.stringify(newTransactions))
      ]);

      // Sincronizar con Supabase si hay usuario autenticado
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('usuarios')
          .update({ maneki_coins: coins })
          .eq('id', user.id);
      }
    } catch (error) {
      console.log('Error guardando datos de fichas:', error);
    }
  };

  const addCoins = async (amount, description = 'Depósito') => {
    try {
      const newBalance = manekiCoins + amount;
      const transactionId = Date.now().toString();
      
      const newTransaction = {
        id: transactionId,
        amount: amount,
        type: 'compra',
        description: description,
        date: new Date().toISOString(),
        balance: newBalance
      };

      const updatedTransactions = [newTransaction, ...transactions.slice(0, 49)];
      
      // Actualizar estado local
      setManekiCoins(newBalance);
      setTransactions(updatedTransactions);
      
      // Guardar datos
      await saveCoinsData(newBalance, updatedTransactions);

      // Registrar transacción en Supabase si hay usuario autenticado
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('transactions')
          .insert({
            user_id: user.id,
            type: 'compra',
            amount: amount,
            description: description
          });
      }

      return newBalance;
    } catch (error) {
      console.log('Error agregando monedas:', error);
      throw error;
    }
  };

  const subtractCoins = async (amount, description = 'Apuesta') => {
    try {
      if (manekiCoins < amount) {
        throw new Error('Fondos insuficientes');
      }

      const newBalance = manekiCoins - amount;
      const transactionId = Date.now().toString();

      const newTransaction = {
        id: transactionId,
        amount: -amount,
        type: 'gasto',
        description: description,
        date: new Date().toISOString(),
        balance: newBalance
      };

      const updatedTransactions = [newTransaction, ...transactions.slice(0, 49)];
      
      // Actualizar estado local
      setManekiCoins(newBalance);
      setTransactions(updatedTransactions);
      
      // Guardar datos
      await saveCoinsData(newBalance, updatedTransactions);

      // Registrar transacción en Supabase si hay usuario autenticado
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('transactions')
          .insert({
            user_id: user.id,
            type: 'gasto',
            amount: -amount,
            description: description
          });
      }

      return newBalance;
    } catch (error) {
      console.log('Error restando monedas:', error);
      throw error;
    }
  };

  const transferCoins = async (amount, recipientIdentifier, description = 'Transferencia') => {
    try {
      if (manekiCoins < amount) {
        throw new Error('Fondos insuficientes para la transferencia');
      }

      if (amount <= 0) {
        throw new Error('El monto debe ser mayor a 0');
      }

      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) {
        throw new Error('Usuario no autenticado');
      }

      // Buscar al usuario destinatario por email o casino_id
      const { data: recipientData, error: recipientError } = await supabase
        .from('usuarios')
        .select('id, nombre_completo, email, casino_id, maneki_coins')
        .or(`email.eq.${recipientIdentifier},casino_id.eq.${recipientIdentifier}`)
        .single();

      if (recipientError || !recipientData) {
        throw new Error('Usuario destinatario no encontrado');
      }

      if (recipientData.id === currentUser.id) {
        throw new Error('No puedes transferirte a ti mismo');
      }

      const newBalance = manekiCoins - amount;
      const transactionId = Date.now().toString();

      // Actualizar monedas del remitente (localmente)
      setManekiCoins(newBalance);
      
      // Crear transacción local
      const newTransaction = {
        id: transactionId,
        amount: -amount,
        type: 'transferencia_saliente',
        description: `${description} a ${recipientData.nombre_completo}`,
        date: new Date().toISOString(),
        balance: newBalance,
        recipient: recipientData.nombre_completo,
        user_dest: recipientData.casino_id || recipientData.email
      };

      const updatedTransactions = [newTransaction, ...transactions.slice(0, 49)];
      setTransactions(updatedTransactions);

      // Guardar localmente
      await saveCoinsData(newBalance, updatedTransactions);

      // Realizar la transferencia en Supabase
      // 1. Restar monedas al remitente
      const { error: senderError } = await supabase
        .from('usuarios')
        .update({ maneki_coins: newBalance })
        .eq('id', currentUser.id);

      if (senderError) throw senderError;

      // 2. Sumar monedas al destinatario
      const recipientNewBalance = (recipientData.maneki_coins || 0) + amount;
      const { error: recipientUpdateError } = await supabase
        .from('usuarios')
        .update({ maneki_coins: recipientNewBalance })
        .eq('id', recipientData.id);

      if (recipientUpdateError) throw recipientUpdateError;

      // 3. Registrar transacción del remitente
      const { error: senderTransactionError } = await supabase
        .from('transactions')
        .insert({
          user_id: currentUser.id,
          type: 'transferencia_saliente',
          amount: -amount,
          description: `Transferencia a ${recipientData.nombre_completo} (${recipientData.casino_id || recipientData.email})`,
          user_dest: recipientData.casino_id || recipientData.email
        });

      if (senderTransactionError) throw senderTransactionError;

      // 4. Registrar transacción del destinatario
      const { error: recipientTransactionError } = await supabase
        .from('transactions')
        .insert({
          user_id: recipientData.id,
          type: 'transferencia_entrante',
          amount: amount,
          description: `Transferencia de ${currentUser.email}`,
          user_dest: recipientData.casino_id || recipientData.email
        });

      if (recipientTransactionError) throw recipientTransactionError;

      return {
        success: true,
        newBalance,
        recipientName: recipientData.nombre_completo,
        recipientId: recipientData.casino_id || recipientData.email
      };

    } catch (error) {
      console.log('Error en transferencia:', error);
      // Revertir cambios locales si hay error
      await loadCoinsData();
      throw error;
    }
  };

  const resetCoins = async () => {
    const initialCoins = 10000;
    setManekiCoins(initialCoins);
    setTransactions([]);
    await saveCoinsData(initialCoins, []);
  };

  const getTransactionHistory = (limit = 50) => {
    return transactions.slice(0, limit);
  };

  const canAfford = (amount) => manekiCoins >= amount;

  const getDailyBonus = async () => {
    const bonusAmount = 1000;
    return await addCoins(bonusAmount, 'Bono diario');
  };

  // Función para sincronizar con Supabase (útil cuando el usuario inicia sesión)
  const syncWithSupabase = async (userId) => {
    try {
      await loadFromSupabase(userId);
    } catch (error) {
      console.log('Error sincronizando con Supabase:', error);
    }
  };

  const value = {
    manekiCoins,
    transactions,
    isLoading,
    addCoins,
    subtractCoins,
    transferCoins, // ✅ Función de transferencia agregada
    resetCoins,
    getTransactionHistory,
    canAfford,
    getDailyBonus,
    syncWithSupabase
  };

  return (
    <CoinsContext.Provider value={value}>
      {children}
    </CoinsContext.Provider>
  );
};
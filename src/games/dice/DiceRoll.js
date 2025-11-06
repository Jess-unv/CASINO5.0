// src/games/dice/DiceRoll.js
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function DiceRoll({ navigation }) {
  const [coins, setCoins] = useState(1000);
  const [bet, setBet] = useState(0);
  const [dice, setDice] = useState([1, 1]);
  const [gameState, setGameState] = useState('betting');
  const [result, setResult] = useState('');

  const diceFaces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

  const placeBet = (amount, prediction) => {
    if (coins < amount) return;
    
    setBet(amount);
    setCoins(coins - amount);
    setGameState('rolling');
    
    // Tirar dados
    const roll1 = Math.floor(Math.random() * 6) + 1;
    const roll2 = Math.floor(Math.random() * 6) + 1;
    const total = roll1 + roll2;
    
    setDice([roll1, roll2]);

    let winAmount = 0;
    let resultText = '';

    if (prediction === 'high' && total > 7) {
      winAmount = amount * 2;
      resultText = `¡Alto! ${total} > 7 +${winAmount} coins`;
    } else if (prediction === 'low' && total < 7) {
      winAmount = amount * 2;
      resultText = `¡Bajo! ${total} < 7 +${winAmount} coins`;
    } else if (prediction === 'seven' && total === 7) {
      winAmount = amount * 4;
      resultText = `¡SIETE! ${total} = 7 +${winAmount} coins`;
    } else {
      resultText = `Total: ${total}. Sin premio`;
    }

    if (winAmount > 0) {
      setCoins(coins + winAmount);
    }

    setResult(resultText);
    setGameState('result');
  };

  const resetGame = () => {
    setBet(0);
    setGameState('betting');
    setResult('');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFD700" />
        </TouchableOpacity>
        <Text style={styles.coins}>💰 {coins} coins</Text>
      </View>

      <Text style={styles.title}>🎯 Dice Roll</Text>

      {/* Dados */}
      <View style={styles.diceContainer}>
        <Text style={styles.dice}>{diceFaces[dice[0] - 1]}</Text>
        <Text style={styles.dice}>{diceFaces[dice[1] - 1]}</Text>
      </View>

      <Text style={styles.total}>Total: {dice[0] + dice[1]}</Text>

      {result ? <Text style={styles.result}>{result}</Text> : null}

      {/* Controles */}
      <View style={styles.controls}>
        {gameState === 'betting' && (
          <View style={styles.betContainer}>
            <Text style={styles.betTitle}>Selecciona apuesta y predicción:</Text>
            <View style={styles.betAmounts}>
              {[10, 25, 50, 100].map(amount => (
                <TouchableOpacity
                  key={amount}
                  style={[styles.amountButton, coins < amount && styles.disabledButton]}
                  onPress={() => setBet(amount)}
                  disabled={coins < amount}
                >
                  <Text style={styles.amountButtonText}>{amount}</Text>
                </TouchableOpacity>
              ))}
            </View>
            
            <Text style={styles.currentBet}>Apuesta: {bet} coins</Text>
            
            <View style={styles.predictionButtons}>
              <TouchableOpacity 
                style={[styles.predictionButton, { backgroundColor: '#DC2626' }]}
                onPress={() => placeBet(bet, 'low')}
                disabled={bet === 0}
              >
                <Text style={styles.predictionButtonText}>BAJO {"<7"} (x2)</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.predictionButton, { backgroundColor: '#FFD700' }]}
                onPress={() => placeBet(bet, 'seven')}
                disabled={bet === 0}
              >
                <Text style={styles.predictionButtonText}>SIETE =7 (x4)</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.predictionButton, { backgroundColor: '#2563EB' }]}
                onPress={() => placeBet(bet, 'high')}
                disabled={bet === 0}
              >
                <Text style={styles.predictionButtonText}>ALTO {">7"} (x2)</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {gameState === 'result' && (
          <TouchableOpacity style={styles.resetButton} onPress={resetGame}>
            <Text style={styles.resetButtonText}>Tirar Otra Vez</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F0F',
    padding: 20,
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
  },
  backButton: {
    padding: 10,
  },
  coins: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
  },
  title: {
    color: '#FFD700',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 30,
  },
  diceContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
  },
  dice: {
    fontSize: 80,
    marginHorizontal: 20,
  },
  total: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  result: {
    color: '#FFD700',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: 'bold',
  },
  controls: {
    alignItems: 'center',
  },
  betContainer: {
    alignItems: 'center',
  },
  betTitle: {
    color: '#FFF',
    fontSize: 16,
    marginBottom: 15,
    textAlign: 'center',
  },
  betAmounts: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  amountButton: {
    backgroundColor: '#333',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 10,
    marginHorizontal: 5,
  },
  amountButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  disabledButton: {
    backgroundColor: '#666',
  },
  currentBet: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  predictionButtons: {
    width: '100%',
  },
  predictionButton: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  predictionButtonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16,
  },
  resetButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
  },
  resetButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
// src/games/dice/Craps.js
import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Animated,
  Easing,
  Dimensions,
  ScrollView,
  SafeAreaView,
  Vibration,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCoins } from '../../context/CoinsContext';
import { Audio } from 'expo-av';

const { width, height } = Dimensions.get('window');

// Hook de sonidos para Craps - USANDO SONIDOS EXISTENTES
const useGameSounds = () => {
  const [sounds, setSounds] = useState({});

  const loadSounds = async () => {
    try {
      console.log('🔊 Cargando sonidos para Craps...');
      
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      const soundObjects = {};

      // Usando los sonidos que ya tienes en assets
      const soundTypes = [
        { key: 'card', file: require('../../assets/sounds/card.mp3') },
        { key: 'click', file: require('../../assets/sounds/click.mp3') },
        { key: 'coin', file: require('../../assets/sounds/coin.mp3') },
        { key: 'error', file: require('../../assets/sounds/error.mp3') },
        { key: 'success', file: require('../../assets/sounds/success.mp3') }
      ];

      for (const { key, file } of soundTypes) {
        try {
          const soundObject = new Audio.Sound();
          await soundObject.loadAsync(file);
          soundObjects[key] = soundObject;
        } catch (error) {
          console.log(`❌ Error cargando sonido ${key}:`, error);
        }
      }

      setSounds(soundObjects);
      
    } catch (error) {
      console.log('❌ Error inicializando sistema de sonido:', error);
    }
  };

  const playSound = async (type) => {
    try {
      let soundKey;
      switch(type) {
        case 'win':
          soundKey = 'success';
          break;
        case 'lose':
          soundKey = 'error';
          break;
        case 'dice':
          soundKey = 'card'; // Usar card.mp3 para el sonido de dados
          break;
        case 'chip':
        case 'coin':
          soundKey = 'coin';
          break;
        case 'click':
        default:
          soundKey = 'click';
      }
      
      if (sounds[soundKey]) {
        await sounds[soundKey].replayAsync();
      } else {
        playVibration(type);
      }
      
    } catch (error) {
      playVibration(type);
    }
  };

  const playVibration = (type) => {
    switch(type) {
      case 'win':
        Vibration.vibrate([0, 100, 50, 100, 50, 100]);
        break;
      case 'lose':
        Vibration.vibrate([0, 300, 100, 300]);
        break;
      case 'dice':
        Vibration.vibrate([0, 50, 25, 50]);
        break;
      case 'chip':
      case 'coin':
        Vibration.vibrate(20);
        break;
      case 'click':
      default:
        Vibration.vibrate(15);
    }
  };

  useEffect(() => {
    loadSounds();
    
    return () => {
      Object.values(sounds).forEach(sound => {
        if (sound) {
          sound.unloadAsync();
        }
      });
    };
  }, []);

  return playSound;
};

export default function Craps({ navigation }) {
  const { manekiCoins, addCoins, subtractCoins, canAfford } = useCoins();
  const playSound = useGameSounds();
  
  const [bet, setBet] = useState(0);
  const [dice1, setDice1] = useState(1);
  const [dice2, setDice2] = useState(1);
  const [gameState, setGameState] = useState('betting');
  const [result, setResult] = useState('');
  const [winAmount, setWinAmount] = useState(0);
  const [point, setPoint] = useState(null);
  const [phase, setPhase] = useState('comeOut'); // 'comeOut' or 'point'
  
  const diceAnimations = useState(new Animated.Value(0))[0];
  const resultAnimations = useState(new Animated.Value(0))[0];
  const [pulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    const initializeAudio = async () => {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
    };
    initializeAudio();
  }, []);

  const diceFaces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const diceValues = [1, 2, 3, 4, 5, 6];

  const animateDice = () => {
    diceAnimations.setValue(0);
    Animated.timing(diceAnimations, {
      toValue: 1,
      duration: 800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const animateResult = () => {
    resultAnimations.setValue(0);
    Animated.spring(resultAnimations, {
      toValue: 1,
      friction: 8,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  const pulseAnimation = () => {
    Animated.sequence([
      Animated.timing(pulseAnim, {
        toValue: 1.1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const placeBet = async (amount) => {
    if (!canAfford(amount)) {
      await playSound('error');
      Alert.alert('Fondos Insuficientes', 'No tienes suficientes Maneki Coins para esta apuesta');
      return;
    }

    setBet(amount);
    subtractCoins(amount, `Apuesta en Craps`);
    await playSound('coin');
    pulseAnimation();

    setGameState('rolling');
    setResult('');
    setPoint(null);
    setPhase('comeOut');
  };

  const rollDice = async () => {
    await playSound('dice');
    animateDice();

    setGameState('rolling');

    // Animación de dados rodando
    let rollCount = 0;
    const maxRolls = 8;
    const rollInterval = setInterval(() => {
      const tempRoll1 = diceValues[Math.floor(Math.random() * 6)];
      const tempRoll2 = diceValues[Math.floor(Math.random() * 6)];
      
      setDice1(tempRoll1);
      setDice2(tempRoll2);
      
      rollCount++;
      if (rollCount >= maxRolls) {
        clearInterval(rollInterval);
        
        // Resultado final
        setTimeout(() => {
          const finalRoll1 = diceValues[Math.floor(Math.random() * 6)];
          const finalRoll2 = diceValues[Math.floor(Math.random() * 6)];
          const total = finalRoll1 + finalRoll2;
          
          setDice1(finalRoll1);
          setDice2(finalRoll2);
          determineResult(total);
        }, 200);
      }
    }, 100);
  };

  const determineResult = async (total) => {
    let finalWinAmount = 0;
    let resultMessage = '';
    let newPoint = point;
    let newPhase = phase;

    if (phase === 'comeOut') {
      // Fase de salida
      if (total === 7 || total === 11) {
        // Ganador natural
        finalWinAmount = bet * 2;
        resultMessage = `🎉 ¡GANADOR NATURAL! ${total}`;
        await playSound('win');
      } else if (total === 2 || total === 3 || total === 12) {
        // Craps - pierde
        resultMessage = `💔 CRAPS! ${total} - Pierdes`;
        await playSound('lose');
      } else {
        // Establecer punto
        newPoint = total;
        newPhase = 'point';
        finalWinAmount = 0;
        resultMessage = `🎯 PUNTO ESTABLECIDO: ${total}`;
        await playSound('click');
      }
    } else {
      // Fase de punto
      if (total === point) {
        // Gana el punto
        finalWinAmount = bet * 2;
        resultMessage = `🎊 ¡PUNTO GANADO! ${total}`;
        await playSound('win');
        newPoint = null;
        newPhase = 'comeOut';
      } else if (total === 7) {
        // Siete fuera - pierde
        resultMessage = `❌ SIETE FUERA! ${total} - Pierdes`;
        await playSound('lose');
        newPoint = null;
        newPhase = 'comeOut';
      } else {
        // Continúa rodando
        finalWinAmount = 0;
        resultMessage = `🔄 Rodada: ${total} - Buscando Punto ${point}`;
        await playSound('click');
      }
    }

    if (finalWinAmount > 0) {
      addCoins(finalWinAmount, `Ganancia en Craps - ${resultMessage.split(' ')[0]}`);
      await playSound('coin');
    }

    setWinAmount(finalWinAmount);
    setResult(resultMessage);
    setPoint(newPoint);
    setPhase(newPhase);
    setGameState('result');
    animateResult();
    pulseAnimation();
  };

  const resetGame = async () => {
    setBet(0);
    setGameState('betting');
    setResult('');
    setWinAmount(0);
    setPoint(null);
    setPhase('comeOut');
    await playSound('click');
  };

  const continueGame = async () => {
    setGameState('rolling');
    await rollDice();
  };

  const renderDice = (diceValue, index) => {
    const diceAnimation = {
      transform: [
        {
          rotate: diceAnimations.interpolate({
            inputRange: [0, 1],
            outputRange: ['0deg', '720deg'],
          }),
        },
        {
          scale: diceAnimations.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: [1, 1.2, 1],
          }),
        },
      ],
      opacity: diceAnimations,
    };

    return (
      <Animated.View key={index} style={[styles.dice, diceAnimation]}>
        <Text style={styles.diceFace}>{diceFaces[diceValue - 1]}</Text>
        <Text style={styles.diceValue}>{diceValue}</Text>
      </Animated.View>
    );
  };

  const betAmounts = [50, 100, 250, 500];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header profesional */}
        <Animated.View style={[styles.header, { transform: [{ scale: pulseAnim }] }]}>
          <View style={styles.coinsContainer}>
            <Text style={styles.coinsLabel}>SALDO DISPONIBLE</Text>
            <View style={styles.coinsDisplay}>
              <Ionicons name="diamond" size={16} color="#FFD700" />
              <Text style={styles.coins}>{manekiCoins.toLocaleString()} MC</Text>
            </View>
          </View>
          
          <View style={styles.titleContainer}>
            <Text style={styles.title}>CRAPS</Text>
            <Text style={styles.subtitle}>Juego de Dados</Text>
          </View>

          {/* Botón de retroceso en lugar de salir del juego */}
          <TouchableOpacity 
            style={styles.backButton}
            onPress={async () => {
              await playSound('click');
              navigation.goBack();
            }}
          >
            <Ionicons name="arrow-back" size={24} color="#FFD700" />
          </TouchableOpacity>
        </Animated.View>

        {/* Área de dados */}
        <View style={styles.diceArea}>
          <View style={styles.areaHeader}>
            <Text style={styles.areaTitle}>TIRADA ACTUAL</Text>
            <Text style={styles.areaScore}>
              {dice1 + dice2}
            </Text>
          </View>
          
          <View style={styles.diceContainer}>
            {renderDice(dice1, 1)}
            {renderDice(dice2, 2)}
          </View>

          <Text style={styles.total}>Total: {dice1 + dice2}</Text>

          {point && (
            <View style={styles.pointContainer}>
              <Text style={styles.pointText}>PUNTO ACTUAL: {point}</Text>
            </View>
          )}
        </View>

        {/* Información de fase */}
        <View style={styles.phaseContainer}>
          <Text style={styles.phaseTitle}>
            {phase === 'comeOut' ? 'FASE DE SALIDA' : 'FASE DE PUNTO'}
          </Text>
          <Text style={styles.phaseDescription}>
            {phase === 'comeOut' 
              ? 'Gana con 7 u 11 • Pierde con 2, 3 o 12 • Otros números establecen punto'
              : `Gana con ${point} • Pierde con 7 • Otros números continúan el juego`
            }
          </Text>
        </View>

        {/* Mensaje de resultado */}
        {result && (
          <Animated.View style={[
            styles.messageContainer,
            {
              transform: [
                {
                  scale: resultAnimations.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.9, 1],
                  })
                },
                {
                  scale: pulseAnim
                }
              ]
            }
          ]}>
            <Text style={[
              styles.message,
              winAmount > 0 ? styles.winMessage : 
              result.includes('Pierdes') || result.includes('CRAPS') ? styles.loseMessage : styles.infoMessage
            ]}>
              {result}
            </Text>
            {winAmount > 0 && (
              <View style={styles.winContainer}>
                <Text style={styles.winAmount}>+{winAmount.toLocaleString()} MC</Text>
                <Text style={styles.winMultiplier}>Multiplicador 2x</Text>
              </View>
            )}
            {bet > 0 && gameState === 'result' && (
              <Text style={styles.betInfo}>Apuesta: {bet.toLocaleString()} MC</Text>
            )}
          </Animated.View>
        )}

        {/* Controles del juego */}
        <View style={styles.controls}>
          {gameState === 'betting' && (
            <View style={styles.betContainer}>
              <Text style={styles.betTitle}>SELECCIONE SU APUESTA</Text>
              
              <View style={styles.betAmounts}>
                {betAmounts.map(amount => (
                  <TouchableOpacity 
                    key={amount}
                    style={[
                      styles.betAmountButton,
                      !canAfford(amount) && styles.disabledButton,
                      bet === amount && styles.selectedBet
                    ]}
                    onPress={async () => {
                      if (canAfford(amount)) {
                        setBet(amount);
                        await playSound('click');
                        pulseAnimation();
                      } else {
                        await playSound('error');
                      }
                    }}
                    disabled={!canAfford(amount)}
                  >
                    <Text style={styles.betAmountText}>{amount.toLocaleString()}</Text>
                    <Text style={styles.betAmountSubtext}>MC</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.currentBet}>
                {bet > 0 ? `Apuesta seleccionada: ${bet.toLocaleString()} MC` : 'Seleccione un monto de apuesta'}
              </Text>

              <TouchableOpacity 
                style={[
                  styles.startButton,
                  bet === 0 && styles.disabledButton
                ]}
                onPress={() => bet > 0 && placeBet(bet)}
                disabled={bet === 0}
              >
                <Ionicons name="play" size={20} color="#FFF" />
                <Text style={styles.startButtonText}>INICIAR JUEGO</Text>
              </TouchableOpacity>
            </View>
          )}

          {gameState === 'rolling' && (
            <TouchableOpacity style={styles.rollButton} onPress={rollDice}>
              <Ionicons name="dice" size={20} color="#FFF" />
              <Text style={styles.rollButtonText}>LANZAR DADOS</Text>
            </TouchableOpacity>
          )}

          {gameState === 'result' && phase === 'point' && (
            <View style={styles.pointActions}>
              <TouchableOpacity style={styles.continueButton} onPress={continueGame}>
                <Ionicons name="refresh" size={20} color="#FFF" />
                <Text style={styles.continueButtonText}>CONTINUAR</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.resetButton} onPress={resetGame}>
                <Ionicons name="stop" size={20} color="#FFF" />
                <Text style={styles.resetButtonText}>FINALIZAR</Text>
              </TouchableOpacity>
            </View>
          )}

          {gameState === 'result' && phase === 'comeOut' && (
            <TouchableOpacity style={styles.playAgainButton} onPress={resetGame}>
              <Ionicons name="refresh" size={20} color="#FFF" />
              <Text style={styles.playAgainText}>JUGAR DE NUEVO</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Reglas del juego */}
        <View style={styles.rulesContainer}>
          <Text style={styles.rulesTitle}>REGLAS DEL CRAPS</Text>
          <View style={styles.rulesGrid}>
            <View style={styles.ruleItem}>
              <Text style={styles.ruleNumbers}>7 • 11</Text>
              <Text style={styles.ruleText}>Ganador Natural</Text>
              <Text style={styles.ruleMultiplier}>Gana 2x</Text>
            </View>
            <View style={styles.ruleItem}>
              <Text style={styles.ruleNumbers}>2 • 3 • 12</Text>
              <Text style={styles.ruleText}>Craps</Text>
              <Text style={styles.ruleMultiplier}>Pierde</Text>
            </View>
            <View style={styles.ruleItem}>
              <Text style={styles.ruleNumbers}>4-6 • 8-10</Text>
              <Text style={styles.ruleText}>Establece Punto</Text>
              <Text style={styles.ruleMultiplier}>Gana 2x si repite</Text>
            </View>
          </View>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 30, // Reducido ya que no hay footer
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
    paddingHorizontal: 5,
  },
  coinsContainer: {
    alignItems: 'flex-start',
    flex: 1,
  },
  coinsLabel: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 5,
    letterSpacing: 0.5,
  },
  coinsDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#FFD700',
    gap: 8,
  },
  coins: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
  },
  titleContainer: {
    alignItems: 'center',
    flex: 1,
  },
  title: {
    color: '#FFD700',
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  subtitle: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '300',
    marginTop: 2,
  },
  backButton: {
    padding: 10,
    alignItems: 'flex-end',
    flex: 0.2,
  },
  diceArea: {
    backgroundColor: 'rgba(26, 26, 26, 0.9)',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#333',
    alignItems: 'center',
  },
  areaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
  },
  areaTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  areaScore: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
    backgroundColor: 'rgba(139, 0, 0, 0.3)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  diceContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 15,
  },
  dice: {
    width: 80,
    height: 80,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    borderWidth: 2,
    borderColor: '#E5E5E5',
  },
  diceFace: {
    fontSize: 40,
  },
  diceValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000',
    marginTop: 4,
  },
  total: {
    color: '#FFD700',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  pointContainer: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  pointText: {
    color: '#F59E0B',
    fontSize: 16,
    fontWeight: 'bold',
  },
  phaseContainer: {
    backgroundColor: 'rgba(26, 26, 26, 0.9)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#2563EB',
  },
  phaseTitle: {
    color: '#2563EB',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  phaseDescription: {
    color: '#FFF',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  messageContainer: {
    alignItems: 'center',
    marginVertical: 15,
    padding: 20,
    backgroundColor: 'rgba(26, 26, 26, 0.9)',
    borderRadius: 12,
    borderWidth: 2,
    minHeight: 80,
    justifyContent: 'center',
  },
  message: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    letterSpacing: 0.8,
    lineHeight: 22,
  },
  winMessage: {
    color: '#10B981',
    borderColor: '#10B981',
  },
  loseMessage: {
    color: '#EF4444',
    borderColor: '#EF4444',
  },
  infoMessage: {
    color: '#2563EB',
    borderColor: '#2563EB',
  },
  winContainer: {
    alignItems: 'center',
    marginTop: 10,
  },
  winAmount: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
  },
  winMultiplier: {
    color: '#FFF',
    fontSize: 14,
    marginTop: 4,
    opacity: 0.9,
  },
  betInfo: {
    color: '#FFF',
    fontSize: 14,
    marginTop: 8,
    opacity: 0.8,
  },
  controls: {
    marginTop: 10,
    marginBottom: 30,
  },
  betContainer: {
    alignItems: 'center',
  },
  betTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    letterSpacing: 1,
    textAlign: 'center',
  },
  betAmounts: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginBottom: 20,
    gap: 12,
  },
  betAmountButton: {
    backgroundColor: '#2A2A2A',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#444',
    minWidth: 80,
  },
  selectedBet: {
    borderColor: '#FFD700',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
  },
  betAmountText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
  },
  betAmountSubtext: {
    color: '#FFF',
    fontSize: 11,
    marginTop: 2,
    opacity: 0.8,
  },
  currentBet: {
    color: '#FFD700',
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    backgroundColor: 'rgba(139, 0, 0, 0.3)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 35,
    paddingVertical: 15,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#059669',
    gap: 10,
  },
  startButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 0.8,
  },
  rollButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 35,
    paddingVertical: 15,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#1D4ED8',
    gap: 10,
  },
  rollButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 0.8,
  },
  pointActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#1D4ED8',
    gap: 10,
    flex: 1,
  },
  continueButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6B7280',
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#4B5563',
    gap: 10,
    flex: 1,
  },
  resetButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  playAgainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 35,
    paddingVertical: 15,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#059669',
    gap: 10,
  },
  playAgainText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 0.8,
  },
  rulesContainer: {
    backgroundColor: 'rgba(26, 26, 26, 0.9)',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#333',
  },
  rulesTitle: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
    letterSpacing: 1,
  },
  rulesGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ruleItem: {
    alignItems: 'center',
    flex: 1,
    padding: 10,
  },
  ruleNumbers: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },
  ruleText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  ruleMultiplier: {
    color: '#10B981',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  bottomSpacer: {
    height: 20,
  },
  disabledButton: {
    backgroundColor: '#1A1A1A',
    borderColor: '#333',
    opacity: 0.5,
  },
});
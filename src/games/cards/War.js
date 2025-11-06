// src/games/cards/War.js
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

// Hook de sonidos para War
const useGameSounds = () => {
  const [sounds, setSounds] = useState({});

  const loadSounds = async () => {
    try {
      console.log('🔊 Cargando sonidos para War...');
      
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      const soundObjects = {};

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
        case 'card':
          soundKey = 'card';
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
      case 'card':
        Vibration.vibrate(30);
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

export default function War({ navigation }) {
  const { manekiCoins, addCoins, subtractCoins, canAfford } = useCoins();
  const playSound = useGameSounds();
  
  const [bet, setBet] = useState(0);
  const [playerCard, setPlayerCard] = useState(null);
  const [dealerCard, setDealerCard] = useState(null);
  const [gameState, setGameState] = useState('betting');
  const [result, setResult] = useState('');
  const [winAmount, setWinAmount] = useState(0);
  const [isWar, setIsWar] = useState(false);
  
  const cardAnimations = useState(new Animated.Value(0))[0];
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

  const cardValues = {
    '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, 
    '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
  };

  const suits = ['♠', '♥', '♦', '♣'];

  const dealCard = () => {
    const values = Object.keys(cardValues);
    const value = values[Math.floor(Math.random() * values.length)];
    const suit = suits[Math.floor(Math.random() * suits.length)];
    return { value, suit, numeric: cardValues[value] };
  };

  const animateCards = () => {
    cardAnimations.setValue(0);
    Animated.timing(cardAnimations, {
      toValue: 1,
      duration: 600,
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

  const startGame = async (betAmount) => {
    if (!canAfford(betAmount)) {
      await playSound('error');
      Alert.alert('Fondos Insuficientes', 'No tienes suficientes Maneki Coins para esta apuesta');
      return;
    }

    setBet(betAmount);
    subtractCoins(betAmount, `Apuesta en War`);
    await playSound('coin');
    pulseAnimation();
    animateCards();

    setGameState('dealing');
    setResult('');
    setIsWar(false);

    // Repartir cartas con delay para efecto dramático
    setTimeout(async () => {
      const newPlayerCard = dealCard();
      const newDealerCard = dealCard();
      
      setPlayerCard(newPlayerCard);
      setDealerCard(newDealerCard);

      // Sonidos de cartas repartidas
      await playSound('card');
      setTimeout(async () => await playSound('card'), 300);

      // Determinar resultado después de mostrar cartas
      setTimeout(() => determineResult(newPlayerCard, newDealerCard, betAmount), 800);
    }, 500);
  };

  const determineResult = async (playerCard, dealerCard, betAmount) => {
    let finalWinAmount = 0;
    let resultMessage = '';
    let war = false;

    if (playerCard.numeric > dealerCard.numeric) {
      // Victoria normal
      finalWinAmount = betAmount * 2;
      resultMessage = `¡VICTORIA! ${playerCard.value}${playerCard.suit} vs ${dealerCard.value}${dealerCard.suit}`;
      await playSound('win');
    } else if (playerCard.numeric < dealerCard.numeric) {
      // Derrota
      resultMessage = `Derrota. ${playerCard.value}${playerCard.suit} vs ${dealerCard.value}${dealerCard.suit}`;
      await playSound('lose');
    } else {
      // Guerra - empate
      war = true;
      finalWinAmount = betAmount * 4;
      resultMessage = `⚔️ ¡GUERRA! ${playerCard.value}${playerCard.suit} vs ${dealerCard.value}${dealerCard.suit}`;
      await playSound('win');
    }

    if (finalWinAmount > 0) {
      addCoins(finalWinAmount, `Ganancia en War${war ? ' - Guerra' : ''}`);
      await playSound('coin');
    }

    setWinAmount(finalWinAmount);
    setResult(resultMessage);
    setIsWar(war);
    setGameState('result');
    animateResult();
    pulseAnimation();
  };

  const resetGame = async () => {
    setBet(0);
    setPlayerCard(null);
    setDealerCard(null);
    setGameState('betting');
    setResult('');
    setWinAmount(0);
    setIsWar(false);
    await playSound('click');
  };

  const renderCard = (card, title, isPlayer = true) => {
    const cardAnimation = {
      transform: [
        {
          translateY: cardAnimations.interpolate({
            inputRange: [0, 1],
            outputRange: [-50, 0],
          }),
        },
        {
          scale: cardAnimations.interpolate({
            inputRange: [0, 1],
            outputRange: [0.8, 1],
          }),
        },
      ],
      opacity: cardAnimations,
    };

    const getCardColor = (suit) => {
      return suit === '♥' || suit === '♦' ? '#DC2626' : '#000000';
    };

    return (
      <View style={styles.cardArea}>
        <View style={styles.areaHeader}>
          <Text style={styles.areaTitle}>{title}</Text>
          <Text style={[
            styles.areaScore,
            { backgroundColor: isPlayer ? 'rgba(37, 99, 235, 0.3)' : 'rgba(220, 38, 38, 0.3)' }
          ]}>
            {card.numeric}
          </Text>
        </View>
        <Animated.View style={[styles.card, cardAnimation]}>
          <Text style={[styles.cardValue, { color: getCardColor(card.suit) }]}>
            {card.value}
          </Text>
          <Text style={[styles.cardSuit, { color: getCardColor(card.suit) }]}>
            {card.suit}
          </Text>
          <View style={styles.cardCorner}>
            <Text style={[styles.cardCornerValue, { color: getCardColor(card.suit) }]}>
              {card.value}
            </Text>
            <Text style={[styles.cardCornerSuit, { color: getCardColor(card.suit) }]}>
              {card.suit}
            </Text>
          </View>
        </Animated.View>
      </View>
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
            <Text style={styles.title}>WAR</Text>
            <Text style={styles.subtitle}>Juego de Cartas</Text>
          </View>
        </Animated.View>

        {/* Área de cartas */}
        {playerCard && dealerCard && (
          <View style={styles.cardsComparison}>
            <View style={styles.vsContainer}>
              <Text style={styles.vsText}>VS</Text>
            </View>
            
            {renderCard(playerCard, 'TU CARTA', true)}
            {renderCard(dealerCard, 'CRUPIER', false)}
          </View>
        )}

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
              ],
              borderColor: isWar ? '#F59E0B' : winAmount > 0 ? '#10B981' : '#EF4444',
              backgroundColor: isWar ? 'rgba(245, 158, 11, 0.1)' : 
                              winAmount > 0 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)'
            }
          ]}>
            <Text style={[
              styles.message,
              { 
                color: isWar ? '#F59E0B' : winAmount > 0 ? '#10B981' : '#EF4444'
              }
            ]}>
              {result}
            </Text>
            {winAmount > 0 && (
              <View style={styles.winContainer}>
                <Text style={styles.winAmount}>+{winAmount.toLocaleString()} MC</Text>
                <Text style={styles.winMultiplier}>
                  {isWar ? 'Multiplicador Guerra 4x' : 'Multiplicador Victoria 2x'}
                </Text>
              </View>
            )}
            {bet > 0 && !winAmount && (
              <Text style={styles.betLost}>Apuesta perdida: {bet.toLocaleString()} MC</Text>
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
                onPress={() => bet > 0 && startGame(bet)}
                disabled={bet === 0}
              >
                <Ionicons name="play" size={20} color="#FFF" />
                <Text style={styles.startButtonText}>INICIAR BATALLA</Text>
              </TouchableOpacity>
            </View>
          )}

          {gameState === 'result' && (
            <TouchableOpacity style={styles.playAgainButton} onPress={resetGame}>
              <Ionicons name="refresh" size={20} color="#FFF" />
              <Text style={styles.playAgainText}>NUEVA BATALLA</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Reglas del juego */}
        <View style={styles.rulesContainer}>
          <Text style={styles.rulesTitle}>REGLAS DE LA BATALLA</Text>
          <View style={styles.rulesGrid}>
            <View style={styles.ruleItem}>
              <Ionicons name="trending-up" size={24} color="#10B981" />
              <Text style={styles.ruleText}>Carta más alta</Text>
              <Text style={styles.ruleMultiplier}>Gana 2x</Text>
            </View>
            <View style={styles.ruleItem}>
              <Ionicons name="swap-horizontal" size={24} color="#F59E0B" />
              <Text style={styles.ruleText}>Empate (GUERRA)</Text>
              <Text style={styles.ruleMultiplier}>Gana 4x</Text>
            </View>
            <View style={styles.ruleItem}>
              <Ionicons name="trending-down" size={24} color="#EF4444" />
              <Text style={styles.ruleText}>Carta más baja</Text>
              <Text style={styles.ruleMultiplier}>Pierde apuesta</Text>
            </View>
          </View>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Footer fijo */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.exitButton}
          onPress={async () => {
            await playSound('click');
            navigation.navigate('Juegos', { screen: 'GamesMain' });
          }}
        >
          <Ionicons name="exit" size={18} color="#FFF" />
          <Text style={styles.exitText}>SALIR DEL JUEGO</Text>
        </TouchableOpacity>
      </View>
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
    paddingBottom: 100,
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
  cardsComparison: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  cardArea: {
    flex: 1,
    alignItems: 'center',
  },
  areaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 15,
    paddingHorizontal: 10,
  },
  areaTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  areaScore: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  vsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  vsText: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: 'bold',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  card: {
    width: 90,
    height: 126,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    position: 'relative',
  },
  cardValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  cardSuit: {
    fontSize: 28,
  },
  cardCorner: {
    position: 'absolute',
    top: 8,
    left: 8,
    alignItems: 'center',
  },
  cardCornerValue: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  cardCornerSuit: {
    fontSize: 10,
  },
  messageContainer: {
    alignItems: 'center',
    marginVertical: 15,
    padding: 20,
    borderRadius: 12,
    borderWidth: 2,
    minHeight: 80,
    justifyContent: 'center',
  },
  message: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    letterSpacing: 0.8,
    lineHeight: 24,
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
  betLost: {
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
    backgroundColor: '#DC2626',
    paddingHorizontal: 35,
    paddingVertical: 15,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#B91C1C',
    gap: 10,
  },
  startButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 0.8,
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
  ruleText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  ruleMultiplier: {
    color: '#FFD700',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  bottomSpacer: {
    height: 20,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0A0A0A',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  exitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6B7280',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#4B5563',
    gap: 8,
  },
  exitText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
    letterSpacing: 0.5,
  },
  disabledButton: {
    backgroundColor: '#1A1A1A',
    borderColor: '#333',
    opacity: 0.5,
  },
});
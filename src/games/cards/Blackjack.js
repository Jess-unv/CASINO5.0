// src/games/cards/Blackjack.js
import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Animated,
  Easing,
  Dimensions,
  Alert,
  ScrollView,
  SafeAreaView,
  Vibration
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCoins } from '../../context/CoinsContext';
import { Audio } from 'expo-av';

const { width, height } = Dimensions.get('window');

// Hook mejorado de sonidos
const useGameSounds = () => {
  const [sounds, setSounds] = useState({});

  // Cargar todos los sonidos al inicializar
  const loadSounds = async () => {
    try {
      console.log('🔊 Cargando sonidos...');
      
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      const soundObjects = {};

      // Cargar cada sonido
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
          console.log(`✅ Sonido ${key} cargado correctamente`);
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
      console.log(`🔊 Reproduciendo sonido: ${type}`);
      
      // Mapeo de tipos de sonido a archivos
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
        console.log(`✅ Sonido ${type} (${soundKey}) reproducido`);
      } else {
        console.log(`⚠️ Sonido ${type} no encontrado, usando vibración`);
        playVibration(type);
      }
      
    } catch (error) {
      console.log(`❌ Error reproduciendo sonido ${type}:`, error);
      playVibration(type);
    }
  };

  const playVibration = (type) => {
    // Vibraciones como fallback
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
      // Limpiar sonidos al desmontar
      Object.values(sounds).forEach(sound => {
        if (sound) {
          sound.unloadAsync();
        }
      });
    };
  }, []);

  return playSound;
};

export default function Blackjack({ navigation }) {
  const { manekiCoins, addCoins, subtractCoins, canAfford } = useCoins();
  const playSound = useGameSounds();
  
  const [bet, setBet] = useState(0);
  const [playerCards, setPlayerCards] = useState([]);
  const [dealerCards, setDealerCards] = useState([]);
  const [playerScore, setPlayerScore] = useState(0);
  const [dealerScore, setDealerScore] = useState(0);
  const [gameStatus, setGameStatus] = useState('betting');
  const [message, setMessage] = useState('Realice su apuesta');
  
  const cardAnimations = useState(new Animated.Value(0))[0];
  const resultAnimations = useState(new Animated.Value(0))[0];
  const [pulseAnim] = useState(new Animated.Value(1));

  // Inicializar sistema de audio al cargar el componente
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
    'A': 11, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, 
    '10': 10, 'J': 10, 'Q': 10, 'K': 10
  };

  const suits = ['♠', '♥', '♦', '♣'];

  const calculateScore = (cards) => {
    let score = cards.reduce((total, card) => total + cardValues[card.value], 0);
    let aces = cards.filter(card => card.value === 'A').length;
    
    while (score > 21 && aces > 0) {
      score -= 10;
      aces--;
    }
    return score;
  };

  const dealCard = () => {
    const values = Object.keys(cardValues);
    const value = values[Math.floor(Math.random() * values.length)];
    const suit = suits[Math.floor(Math.random() * suits.length)];
    return { value, suit };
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
    subtractCoins(betAmount, `Apuesta en Blackjack`);
    await playSound('coin');
    pulseAnimation();
    
    animateCards();

    setTimeout(async () => {
      const playerCard1 = dealCard();
      const playerCard2 = dealCard();
      const dealerCard1 = dealCard();
      const dealerCard2 = dealCard();

      const newPlayerCards = [playerCard1, playerCard2];
      const newDealerCards = [dealerCard1, dealerCard2];

      setPlayerCards(newPlayerCards);
      setDealerCards(newDealerCards);
      
      const playerTotal = calculateScore(newPlayerCards);
      const dealerTotal = calculateScore([dealerCard1]);

      setPlayerScore(playerTotal);
      setDealerScore(dealerTotal);
      setGameStatus('playing');
      setMessage('Su turno: Pedir carta o Plantarse');

      await playSound('card');
      setTimeout(async () => await playSound('card'), 200);

      if (playerTotal === 21) {
        setTimeout(() => checkBlackjack(), 800);
      }
    }, 400);
  };

  const checkBlackjack = async () => {
    if (playerScore === 21 && playerCards.length === 2) {
      const winAmount = Math.floor(bet * 2.5);
      addCoins(winAmount, `Blackjack Natural - Ganancia`);
      setGameStatus('ended');
      setMessage(`¡BLACKJACK! Gana ${winAmount.toLocaleString()} MC`);
      animateResult();
      await playSound('win');
      pulseAnimation();
    }
  };

  const hit = async () => {
    const newCard = dealCard();
    const newPlayerCards = [...playerCards, newCard];
    const newScore = calculateScore(newPlayerCards);

    setPlayerCards(newPlayerCards);
    setPlayerScore(newScore);

    await playSound('card');
    pulseAnimation();

    if (newScore > 21) {
      setGameStatus('ended');
      setMessage('SE PASÓ - Pierde la apuesta');
      animateResult();
      await playSound('lose');
    } else if (newScore === 21) {
      stand();
    }
  };

  const stand = async () => {
    setGameStatus('dealer');
    setMessage('Turno del crupier...');
    await playSound('click');

    setTimeout(() => dealerPlay(), 800);
  };

  const dealerPlay = async () => {
    let currentDealerCards = [...dealerCards];
    let currentDealerScore = calculateScore(currentDealerCards);

    const dealerTurn = async () => {
      if (currentDealerScore < 17) {
        const newCard = dealCard();
        currentDealerCards.push(newCard);
        currentDealerScore = calculateScore(currentDealerCards);
        
        setDealerCards([...currentDealerCards]);
        setDealerScore(currentDealerScore);

        await playSound('card');

        setTimeout(dealerTurn, 800);
      } else {
        determineWinner(currentDealerScore);
      }
    };

    dealerTurn();
  };

  const determineWinner = async (finalDealerScore) => {
    let resultMessage = '';
    let winAmount = 0;

    if (finalDealerScore > 21) {
      resultMessage = `CRUPIER SE PASÓ - Gana ${(bet * 2).toLocaleString()} MC`;
      winAmount = bet * 2;
      await playSound('win');
    } else if (finalDealerScore > playerScore) {
      resultMessage = 'CRUPIER GANA - Pierde la apuesta';
      winAmount = 0;
      await playSound('lose');
    } else if (finalDealerScore < playerScore) {
      resultMessage = `¡FELICIDADES! Gana ${(bet * 2).toLocaleString()} MC`;
      winAmount = bet * 2;
      await playSound('win');
    } else {
      resultMessage = 'EMPATE - Recupera su apuesta';
      winAmount = bet;
      await playSound('click');
    }

    if (winAmount > 0) {
      addCoins(winAmount, `Ganancia en Blackjack`);
    }

    setGameStatus('ended');
    setMessage(resultMessage);
    animateResult();
    pulseAnimation();
  };

  const resetGame = async () => {
    setBet(0);
    setPlayerCards([]);
    setDealerCards([]);
    setPlayerScore(0);
    setDealerScore(0);
    setGameStatus('betting');
    setMessage('Realice su apuesta');
    await playSound('click');
  };

  const renderCard = (card, index, hide = false) => {
    const cardAnimation = {
      transform: [
        {
          translateY: cardAnimations.interpolate({
            inputRange: [0, 1],
            outputRange: [-30, 0],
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
      <Animated.View key={index} style={[styles.card, cardAnimation]}>
        {hide ? (
          <View style={styles.hiddenCard}>
            <View style={styles.cardPattern} />
          </View>
        ) : (
          <>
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
          </>
        )}
      </Animated.View>
    );
  };

  const betAmounts = [100, 250, 500, 1000];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
      >
        {/* Header con efecto de pulso */}
        <Animated.View style={[styles.header, { transform: [{ scale: pulseAnim }] }]}>
          <View style={styles.coinsContainer}>
            <Text style={styles.coinsLabel}>SALDO DISPONIBLE</Text>
            <View style={styles.coinsDisplay}>
              <Ionicons name="diamond" size={16} color="#FFD700" />
              <Text style={styles.coins}>{manekiCoins.toLocaleString()} MC</Text>
            </View>
          </View>
          
          <View style={styles.titleContainer}>
            <Text style={styles.title}>BLACKJACK</Text>
            <Text style={styles.subtitle}>21</Text>
          </View>
        </Animated.View>

        {/* Área del Crupier */}
        <View style={styles.area}>
          <View style={styles.areaHeader}>
            <Text style={styles.areaTitle}>CRUPIER</Text>
            <Text style={styles.areaScore}>
              {gameStatus !== 'playing' ? dealerScore : '?'}
            </Text>
          </View>
          <View style={styles.cardsContainer}>
            {dealerCards.map((card, index) => 
              renderCard(card, index, index === 1 && gameStatus === 'playing')
            )}
          </View>
        </View>

        {/* Mensaje del juego con efecto */}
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
          <Text style={styles.message}>{message}</Text>
          {bet > 0 && (
            <Text style={styles.betDisplay}>Apuesta actual: {bet.toLocaleString()} MC</Text>
          )}
        </Animated.View>

        {/* Área del Jugador */}
        <View style={styles.area}>
          <View style={styles.areaHeader}>
            <Text style={styles.areaTitle}>JUGADOR</Text>
            <Text style={styles.areaScore}>{playerScore}</Text>
          </View>
          <View style={styles.cardsContainer}>
            {playerCards.map((card, index) => renderCard(card, index))}
          </View>
        </View>

        {/* Controles del juego */}
        <View style={styles.controls}>
          {gameStatus === 'betting' && (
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
                <Text style={styles.startButtonText}>INICIAR JUEGO</Text>
              </TouchableOpacity>
            </View>
          )}

          {gameStatus === 'playing' && (
            <View style={styles.gameButtons}>
              <TouchableOpacity style={styles.hitButton} onPress={hit}>
                <Ionicons name="add-circle" size={20} color="#FFF" />
                <Text style={styles.actionButtonText}>PEDIR CARTA</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.standButton} onPress={stand}>
                <Ionicons name="hand-left" size={20} color="#FFF" />
                <Text style={styles.actionButtonText}>PLANTARSE</Text>
              </TouchableOpacity>
            </View>
          )}

          {gameStatus === 'ended' && (
            <View style={styles.endButtons}>
              <TouchableOpacity style={styles.playAgainButton} onPress={resetGame}>
                <Ionicons name="refresh" size={20} color="#FFF" />
                <Text style={styles.playAgainText}>JUGAR DE NUEVO</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      <View style={styles.footer}>
        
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
    fontSize: 16,
    fontWeight: '300',
    marginTop: 2,
  },
  area: {
    backgroundColor: 'rgba(26, 26, 26, 0.9)',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#333',
    minHeight: 140,
  },
  areaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  areaTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 1,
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
  cardsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  card: {
    width: 70,
    height: 98,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    margin: 6,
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
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  cardSuit: {
    fontSize: 24,
  },
  cardCorner: {
    position: 'absolute',
    top: 6,
    left: 6,
    alignItems: 'center',
  },
  cardCornerValue: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  cardCornerSuit: {
    fontSize: 8,
  },
  hiddenCard: {
    width: '100%',
    height: '100%',
    backgroundColor: '#8B0000',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardPattern: {
    width: '70%',
    height: '70%',
    backgroundColor: '#A52A2A',
    borderRadius: 4,
    opacity: 0.6,
  },
  messageContainer: {
    alignItems: 'center',
    marginVertical: 15,
    padding: 20,
    backgroundColor: 'rgba(26, 26, 26, 0.9)',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFD700',
    minHeight: 80,
    justifyContent: 'center',
  },
  message: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    letterSpacing: 0.8,
    lineHeight: 22,
  },
  betDisplay: {
    color: '#FFF',
    fontSize: 14,
    marginTop: 8,
    fontWeight: '600',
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
    fontSize: 16,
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
  gameButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },
  hitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#1D4ED8',
    flex: 1,
    justifyContent: 'center',
    gap: 8,
  },
  standButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#B91C1C',
    flex: 1,
    justifyContent: 'center',
    gap: 8,
  },
  actionButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
    letterSpacing: 0.5,
  },
  endButtons: {
    alignItems: 'center',
  },
  playAgainButton: {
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
  playAgainText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 0.8,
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
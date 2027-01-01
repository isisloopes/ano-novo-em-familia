import React, { useState, useEffect } from 'react';
import { Home } from 'lucide-react';
import { GAMES, GameId } from './types/game';
import { Hub } from './components/Hub';
import { GameHeader } from './components/GameHeader';
import { FamilyPlayersPage } from './components/FamilyPlayersPage';
import { AvatarStudioPage } from './components/AvatarStudioPage';
import { BingoGame } from './games/BingoGame';
import { MimicaGame } from './games/MimicaGame';
import { AmigoSecretoGame } from './games/AmigoSecretoGame';
import { StopGame } from './games/StopGame';
import { QuemSouEuGame } from './games/QuemSouEuGame';
import { ImpostorGame } from './games/ImpostorGame';
import { RoletaGame } from './games/RoletaGame';
import { CincoSegundosGame } from './games/CincoSegundosGame';
import { BatataQuenteGame } from './games/BatataQuenteGame';
import { EuNuncaGame } from './games/EuNuncaGame';
import { DuvidoGame } from './games/DuvidoGame';
import { sound } from './utils/sound';

export function App() {
  const [activeGame, setActiveGame] = useState<GameId>('hub');
  const [returnToGame, setReturnToGame] = useState<Exclude<GameId, 'hub'> | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => sound.isEnabled());

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeGame]);

  const openGameFromHub = (g: Exclude<GameId, 'hub'>) => {
    setReturnToGame(null);
    setActiveGame(g);
  };

  const openRoletaFrom = (source: Exclude<GameId, 'hub'>) => {
    setReturnToGame(source);
    setActiveGame('roleta');
  };

  const handleHeaderBack = () => {
    if (activeGame === 'roleta' && returnToGame) {
      const target = returnToGame;
      setReturnToGame(null);
      setActiveGame(target);
    } else {
      setReturnToGame(null);
      setActiveGame('hub');
    }
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sound.setEnabled(next);
    if (next) sound.click();
  };

  const currentMeta = GAMES.find((g) => g.id === activeGame);

  const renderGame = () => {
    switch (activeGame) {
      case 'jogadores':
        return (
          <FamilyPlayersPage
            onOpenStudio={() => {
              setReturnToGame(null);
              setActiveGame('estudio-avatares');
            }}
          />
        );
      case 'estudio-avatares':
        return (
          <AvatarStudioPage
            onOpenFamilyPlayers={() => {
              setReturnToGame(null);
              setActiveGame('jogadores');
            }}
          />
        );
      case 'bingo':
        return (
          <BingoGame
            onOpenRoleta={() => openRoletaFrom('bingo')}
            onOpenFamilyPlayers={() => {
              setReturnToGame(null);
              setActiveGame('jogadores');
            }}
            onBackToMenu={() => {
              setReturnToGame(null);
              setActiveGame('hub');
            }}
          />
        );
      case 'mimica':
        return <MimicaGame />;
      case 'amigo-secreto':
        return <AmigoSecretoGame />;
      case 'stop':
        return <StopGame />;
      case 'quem-sou-eu':
        return <QuemSouEuGame />;
      case 'impostor':
        return <ImpostorGame />;
      case 'roleta':
        return (
          <RoletaGame
            returnLabel={
              returnToGame
                ? GAMES.find((g) => g.id === returnToGame)?.title
                : undefined
            }
            onReturn={returnToGame ? handleHeaderBack : undefined}
          />
        );
      case 'cinco-segundos':
        return <CincoSegundosGame />;
      case 'batata-quente':
        return <BatataQuenteGame />;
      case 'eu-nunca':
        return <EuNuncaGame />;
      case 'duvido':
        return <DuvidoGame onOpenRoleta={() => openRoletaFrom('duvido')} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen festive-bg text-slate-100">
      {activeGame === 'hub' ? (
        <Hub
          onSelectGame={openGameFromHub}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
        />
      ) : (
        <div className="min-h-screen flex flex-col">
          {activeGame === 'jogadores' ? (
            <GameHeader
              title="Jogadores da Família"
              emoji="👥"
              onBack={handleHeaderBack}
              backLabel="Menu"
              soundEnabled={soundEnabled}
              onToggleSound={toggleSound}
            />
          ) : activeGame === 'estudio-avatares' ? (
            <GameHeader
              title="Estúdio de Avatares IA"
              emoji="🎬"
              onBack={handleHeaderBack}
              backLabel="Menu"
              soundEnabled={soundEnabled}
              onToggleSound={toggleSound}
            />
          ) : (
            currentMeta && (
              <GameHeader
                title={currentMeta.title}
                emoji={currentMeta.emoji}
                onBack={handleHeaderBack}
                backLabel={
                  activeGame === 'roleta' && returnToGame
                    ? `Voltar p/ ${GAMES.find((g) => g.id === returnToGame)?.title ?? 'Jogo'}`
                    : 'Menu'
                }
                soundEnabled={soundEnabled}
                onToggleSound={toggleSound}
              />
            )
          )}
          <main className="flex-1 pb-20">{renderGame()}</main>

          {/* Floating quick-return button on mobile/desktop without losing game progress */}
          <button
            onClick={() => {
              sound.click();
              setReturnToGame(null);
              setActiveGame('hub');
            }}
            aria-label="Voltar ao menu principal"
            title="Voltar ao menu principal (mantém progresso)"
            className="no-print fixed bottom-5 right-5 z-40 flex h-13 w-13 items-center justify-center rounded-full border border-amber-300/60 bg-slate-900/90 text-amber-300 shadow-2xl shadow-black/60 backdrop-blur-md hover:bg-amber-400 hover:text-slate-950 active:scale-95 transition"
          >
            <Home className="w-6 h-6" />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;

import { useGameStore } from '../store/gameStore';
import PlayerInfo from './PlayerInfo';
import DiscardPile from './DiscardPile';
import HandCards from './HandCards';
import CardSelectModal from './CardSelectModal';
import AnnouncementToast from './AnnouncementToast';

interface Props {
  onLeave: () => void;
}

export default function GameBoard({ onLeave }: Props) {
  const { gameState, playerId, error, notification, selectRequest } = useGameStore();
  if (!gameState) return null;

  const me = gameState.players.find((p) => p.id === playerId);
  const others = gameState.players.filter((p) => p.id !== playerId);
  const isMyTurn = gameState.currentTurn === playerId;
  const hasPendingForMe = gameState.pendingAction?.playerId === playerId;

  const top   = others[0];
  const left  = others[1];
  const right = others[2];

  const handleLeave = () => {
    if (window.confirm('ゲームから退出しますか？\n退出すると残りのプレイヤーに通知されます。')) {
      onLeave();
    }
  };

  return (
    <div className="min-h-svh flex flex-col bg-felt select-none">

      {/* ───── 上部バー ───── */}
      <div className="flex items-center justify-between px-3 pt-2">
        <span className="text-white/30 text-xs">大富豪</span>
        <button
          onClick={handleLeave}
          className="text-xs text-white/40 hover:text-red-400 transition-colors px-3 py-1.5 rounded-lg hover:bg-white/10"
        >
          退出する
        </button>
      </div>

      {/* ───── 通知バー ───── */}
      {(error || notification) && (
        <div
          className={`text-center text-sm font-medium py-2 px-4 ${
            error ? 'bg-red-500/80 text-white' : 'bg-yellow-400/80 text-gray-900'
          }`}
        >
          {error || notification}
        </div>
      )}

      {/* ───── ゲームエリア ───── */}
      <div className="flex-1 flex flex-col justify-between p-3 gap-2">

        {/* 上: 相手プレイヤー1 */}
        <div className="flex justify-center">
          {top && (
            <PlayerInfo
              player={top}
              isCurrentTurn={gameState.currentTurn === top.id}
            />
          )}
        </div>

        {/* 中段: 左・フィールド・右 */}
        <div className="flex items-center justify-between flex-1 gap-2">
          <div className="flex-shrink-0">
            {left && (
              <PlayerInfo
                player={left}
                isCurrentTurn={gameState.currentTurn === left.id}
                position="left"
              />
            )}
          </div>

          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <DiscardPile
                field={gameState.field}
                isRevolution={gameState.isRevolution}
                isJackBack={gameState.isJackBack}
                currentSuit={gameState.currentSuit}
              />
              <div className="mt-3">
                {isMyTurn && !hasPendingForMe && (
                  <span className="text-yellow-400 font-bold text-sm animate-pulse">
                    あなたのターン
                  </span>
                )}
                {!isMyTurn && (
                  <span className="text-white/40 text-sm">
                    {gameState.players.find((p) => p.id === gameState.currentTurn)?.name} のターン
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex-shrink-0">
            {right && (
              <PlayerInfo
                player={right}
                isCurrentTurn={gameState.currentTurn === right.id}
                position="right"
              />
            )}
          </div>
        </div>

        {/* 下: 自分 */}
        <div className="flex flex-col items-center gap-2">
          {me && (
            <>
              <div className="flex items-center gap-2">
                <span className="text-white/60 text-sm">{me.name}（あなた）</span>
                <span className="text-white/40 text-xs">{me.hand?.length ?? 0}枚</span>
              </div>
              <HandCards
                hand={me.hand ?? []}
                isMyTurn={isMyTurn && !hasPendingForMe}
                fieldCount={gameState.field.length}
                disabled={!!gameState.pendingAction && !hasPendingForMe}
              />
            </>
          )}
        </div>
      </div>

      {/* ───── カード選択モーダル ───── */}
      {selectRequest && me?.hand && (
        <CardSelectModal
          action={selectRequest.action}
          count={selectRequest.count}
          hand={me.hand}
        />
      )}

      {/* ───── アナウンストースト ───── */}
      <AnnouncementToast />
    </div>
  );
}

/**
 * Subscribes to the connection-state and user-presence events every live page
 * needs, and requests the current online list.
 *
 * @param {import('socket.io-client').Socket} socket
 * @param {Object} handlers
 * @param {(connected: boolean) => void} [handlers.setConnected]
 * @param {(updater: (prev: Set<number>) => Set<number>) => void} handlers.setOnlineUserIds
 * @returns {() => void} unsubscribe
 */
export const subscribePresence = (socket, { setConnected, setOnlineUserIds }) => {
  const onConnect = () => setConnected?.(true);
  const onDisconnect = () => setConnected?.(false);
  const onOnlineList = (list) => {
    setOnlineUserIds(new Set((list || []).map(Number)));
  };
  const onOnlineStatus = (payload) => {
    const { userId, online } = payload || {};
    if (!userId) return;
    setOnlineUserIds((prev) => {
      const next = new Set(prev);
      if (online) next.add(Number(userId));
      else next.delete(Number(userId));
      return next;
    });
  };

  socket.on('connect', onConnect);
  socket.on('disconnect', onDisconnect);
  socket.on('users:online-list', onOnlineList);
  socket.on('users:online-status', onOnlineStatus);
  setConnected?.(socket.connected);
  socket.emit('users:request-online');

  return () => {
    socket.off('connect', onConnect);
    socket.off('disconnect', onDisconnect);
    socket.off('users:online-list', onOnlineList);
    socket.off('users:online-status', onOnlineStatus);
  };
};

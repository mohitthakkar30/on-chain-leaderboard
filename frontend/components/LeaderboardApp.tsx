'use client';

import { useState } from 'react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { Program, AnchorProvider, Wallet, BN } from '@coral-xyz/anchor';
import { SystemProgram } from '@solana/web3.js';
import { PROGRAM_ID, CLUSTER } from '../lib/config';
import { getLeaderboardPDA, getPlayerScorePDA } from '../lib/pda';
import { useTextScramble } from './hooks/useTextScramble';

// Import IDL
import idl from '../../target/idl/leaderboard.json';

export default function LeaderboardApp() {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [activeTab, setActiveTab] = useState('init');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  // Terminal text scramble effect
  const scrambledTitle = useTextScramble('> SOLANA_LEADERBOARD.SYS', 1000);

  // Form states
  const [leaderboardId, setLeaderboardId] = useState('demo');
  const [maxEntries, setMaxEntries] = useState('100');
  const [score, setScore] = useState('');
  const [leaderboardData, setLeaderboardData] = useState<any>(null);
  const [playerData, setPlayerData] = useState<any>(null);

  const getProgram = () => {
    if (!wallet.publicKey) throw new Error('Wallet not connected');

    const provider = new AnchorProvider(
      connection,
      wallet as unknown as Wallet,
      { commitment: 'confirmed' }
    );

    const modifiedIdl = { ...idl, address: PROGRAM_ID.toString() };
    return new Program(modifiedIdl as any, provider);
  };

  const handleInitialize = async () => {
    try {
      setLoading(true);
      setStatus('> INITIALIZING_LEADERBOARD...');

      const program = getProgram();
      const [leaderboardPDA] = getLeaderboardPDA(PROGRAM_ID, leaderboardId);

      const tx = await program.methods
        .initializeLeaderboard(leaderboardId, parseInt(maxEntries))
        .accounts({
          leaderboard: leaderboardPDA,
          authority: wallet.publicKey!,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      setStatus(`> SYSTEM: TRANSACTION_SUCCESS | TX: ${tx.slice(0, 8)}...`);
    } catch (error: any) {
      setStatus(`> ERROR: ${error.message.split(':')[0].toUpperCase()}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitScore = async () => {
    try {
      setLoading(true);
      setStatus('> SUBMITTING_SCORE...');

      const program = getProgram();
      const [leaderboardPDA] = getLeaderboardPDA(PROGRAM_ID, leaderboardId);
      const [playerScorePDA] = getPlayerScorePDA(PROGRAM_ID, wallet.publicKey!, leaderboardId);

      const metadata = Buffer.alloc(32);
      const tx = await program.methods
        .submitScore(new BN(score), Array.from(metadata))
        .accounts({
          leaderboard: leaderboardPDA,
          playerScore: playerScorePDA,
          player: wallet.publicKey!,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      setStatus(`> SYSTEM: SCORE_SUBMITTED | TX: ${tx.slice(0, 8)}...`);
      setScore('');
    } catch (error: any) {
      setStatus(`> ERROR: ${error.message.split(':')[0].toUpperCase()}`);
    } finally {
      setLoading(false);
    }
  };

  const handleViewLeaderboard = async () => {
    try {
      setLoading(true);
      setStatus('> FETCHING_LEADERBOARD_DATA...');

      const program = getProgram();
      const [leaderboardPDA] = getLeaderboardPDA(PROGRAM_ID, leaderboardId);

      const data = await (program.account as any).leaderboard.fetch(leaderboardPDA);
      setLeaderboardData(data);
      setStatus(`> SYSTEM: DATA_LOADED | ENTRIES: ${data.currentEntries}`);
    } catch (error: any) {
      setStatus(`> ERROR: ${error.message.split(':')[0].toUpperCase()}`);
      setLeaderboardData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleViewStats = async () => {
    try {
      setLoading(true);
      setStatus('> FETCHING_PLAYER_STATS...');

      const program = getProgram();
      const [playerScorePDA] = getPlayerScorePDA(PROGRAM_ID, wallet.publicKey!, leaderboardId);

      const data = await (program.account as any).playerScore.fetch(playerScorePDA);
      setPlayerData(data);
      setStatus(`> SYSTEM: STATS_LOADED`);
    } catch (error: any) {
      setStatus(`> ERROR: ${error.message.split(':')[0].toUpperCase()}`);
      setPlayerData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = async () => {
    try {
      setLoading(true);
      setStatus('> CLOSING_ACCOUNT...');

      const program = getProgram();
      const [playerScorePDA] = getPlayerScorePDA(PROGRAM_ID, wallet.publicKey!, leaderboardId);

      await program.methods
        .closePlayerScore()
        .accounts({
          playerScore: playerScorePDA,
          player: wallet.publicKey!,
        })
        .rpc();

      setStatus(`> SYSTEM: ACCOUNT_CLOSED | RENT_RECLAIMED`);
    } catch (error: any) {
      setStatus(`> ERROR: ${error.message.split(':')[0].toUpperCase()}`);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'init', name: 'INIT' },
    { id: 'submit', name: 'SUBMIT' },
    { id: 'view', name: 'VIEW' },
    { id: 'stats', name: 'STATS' },
    { id: 'close', name: 'CLOSE' },
  ];

  return (
    <div className="min-h-screen scanlines noise-overlay" style={{ background: 'var(--color-terminal-bg)' }}>
      {/* Header */}
      <header className="sticky top-0 z-50" style={{
        background: 'var(--color-terminal-surface)',
        borderBottom: '1px solid var(--color-terminal-border)'
      }}>
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="font-terminal" style={{ fontFamily: 'var(--font-terminal)' }}>
              <h1 className="text-2xl tracking-wider" style={{ color: 'var(--color-neon-green)' }}>
                {scrambledTitle}
              </h1>
              <p className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                DEVNET_NODE_ACTIVE | CLUSTER_STATUS: OK | SUPERTEAM_BOUNTY
              </p>
            </div>
            <WalletMultiButton />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {!wallet.connected ? (
          <div className="terminal-window p-12 text-center" style={{ marginTop: '40px' }}>
            <div className="text-6xl mb-4 font-terminal" style={{
              fontFamily: 'var(--font-terminal)',
              color: 'var(--color-neon-cyan)'
            }}>
              [WALLET]
            </div>
            <h2 className="text-2xl font-bold mb-2 font-terminal" style={{
              fontFamily: 'var(--font-terminal)',
              color: 'var(--color-text-primary)'
            }}>
              &gt; CONNECT_WALLET
            </h2>
            <p className="mb-6" style={{ color: 'var(--color-text-secondary)' }}>
              AUTHENTICATION REQUIRED TO ACCESS LEADERBOARD SYSTEM
            </p>
            <WalletMultiButton />
          </div>
        ) : (
          <>
            {/* Main Terminal Window */}
            <div className="terminal-window terminal-brackets overflow-hidden">
              {/* Tab Navigation */}
              <div className="flex border-b" style={{ borderColor: 'var(--color-terminal-border)' }}>
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className="flex-1 py-3 text-sm font-medium transition-all font-mono"
                    style={{
                      background: activeTab === tab.id ? 'var(--color-terminal-border)' : 'transparent',
                      color: activeTab === tab.id ? 'var(--color-neon-green)' : 'var(--color-text-secondary)',
                      borderBottom: activeTab === tab.id ? '2px solid var(--color-neon-green)' : '2px solid transparent',
                      boxShadow: activeTab === tab.id ? 'var(--glow-green)' : 'none',
                    }}
                  >
                    [{tab.name}]
                  </button>
                ))}
              </div>

              {/* Content Area */}
              <div className="p-6">
                {/* INIT Tab */}
                {activeTab === 'init' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                        &gt; LEADERBOARD_ID
                      </label>
                      <input
                        type="text"
                        value={leaderboardId}
                        onChange={(e) => setLeaderboardId(e.target.value)}
                        className="w-full px-4 py-3 font-mono outline-none transition-all"
                        style={{
                          background: 'var(--color-terminal-bg)',
                          border: '1px solid var(--color-terminal-border)',
                          color: 'var(--color-text-primary)',
                        }}
                        placeholder="> ENTER_LEADERBOARD_ID_"
                        onFocus={(e) => e.target.style.borderColor = 'var(--color-neon-green)'}
                        onBlur={(e) => e.target.style.borderColor = 'var(--color-terminal-border)'}
                      />
                    </div>
                    <div>
                      <label className="block text-xs mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                        &gt; MAX_ENTRIES
                      </label>
                      <input
                        type="number"
                        value={maxEntries}
                        onChange={(e) => setMaxEntries(e.target.value)}
                        className="w-full px-4 py-3 font-mono outline-none transition-all"
                        style={{
                          background: 'var(--color-terminal-bg)',
                          border: '1px solid var(--color-terminal-border)',
                          color: 'var(--color-text-primary)',
                        }}
                        placeholder="> ENTER_MAX_ENTRIES_"
                        onFocus={(e) => e.target.style.borderColor = 'var(--color-neon-green)'}
                        onBlur={(e) => e.target.style.borderColor = 'var(--color-terminal-border)'}
                      />
                    </div>
                    <button
                      onClick={handleInitialize}
                      disabled={loading}
                      className="w-full py-3 font-mono font-medium transition-all scanline-sweep-hover"
                      style={{
                        background: 'transparent',
                        border: '1px solid var(--color-neon-green)',
                        color: 'var(--color-neon-green)',
                        opacity: loading ? 0.5 : 1,
                        cursor: loading ? 'not-allowed' : 'pointer',
                      }}
                      onMouseEnter={(e) => {
                        if (!loading) {
                          e.currentTarget.style.boxShadow = 'var(--glow-green)';
                          e.currentTarget.style.background = 'rgba(0, 255, 65, 0.1)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.boxShadow = 'none';
                        e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      {loading ? '[INITIALIZING...]' : '[> INITIALIZE_LEADERBOARD]'}
                    </button>
                  </div>
                )}

                {/* SUBMIT Tab */}
                {activeTab === 'submit' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                        &gt; LEADERBOARD_ID
                      </label>
                      <input
                        type="text"
                        value={leaderboardId}
                        onChange={(e) => setLeaderboardId(e.target.value)}
                        className="w-full px-4 py-3 font-mono outline-none transition-all"
                        style={{
                          background: 'var(--color-terminal-bg)',
                          border: '1px solid var(--color-terminal-border)',
                          color: 'var(--color-text-primary)',
                        }}
                        placeholder="> ENTER_LEADERBOARD_ID_"
                        onFocus={(e) => e.target.style.borderColor = 'var(--color-neon-cyan)'}
                        onBlur={(e) => e.target.style.borderColor = 'var(--color-terminal-border)'}
                      />
                    </div>
                    <div>
                      <label className="block text-xs mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                        &gt; SCORE_VALUE
                      </label>
                      <input
                        type="number"
                        value={score}
                        onChange={(e) => setScore(e.target.value)}
                        className="w-full px-4 py-3 font-mono outline-none transition-all"
                        style={{
                          background: 'var(--color-terminal-bg)',
                          border: '1px solid var(--color-terminal-border)',
                          color: 'var(--color-text-primary)',
                        }}
                        placeholder="> ENTER_SCORE_"
                        onFocus={(e) => e.target.style.borderColor = 'var(--color-neon-cyan)'}
                        onBlur={(e) => e.target.style.borderColor = 'var(--color-terminal-border)'}
                      />
                    </div>
                    <button
                      onClick={handleSubmitScore}
                      disabled={loading}
                      className="w-full py-3 font-mono font-medium transition-all scanline-sweep-hover"
                      style={{
                        background: 'transparent',
                        border: '1px solid var(--color-neon-cyan)',
                        color: 'var(--color-neon-cyan)',
                        opacity: loading ? 0.5 : 1,
                        cursor: loading ? 'not-allowed' : 'pointer',
                      }}
                      onMouseEnter={(e) => {
                        if (!loading) {
                          e.currentTarget.style.boxShadow = 'var(--glow-cyan)';
                          e.currentTarget.style.background = 'rgba(0, 217, 255, 0.1)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.boxShadow = 'none';
                        e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      {loading ? '[SUBMITTING...]' : '[> SUBMIT_SCORE]'}
                    </button>
                  </div>
                )}

                {/* VIEW Tab */}
                {activeTab === 'view' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                        &gt; LEADERBOARD_ID
                      </label>
                      <input
                        type="text"
                        value={leaderboardId}
                        onChange={(e) => setLeaderboardId(e.target.value)}
                        className="w-full px-4 py-3 font-mono outline-none transition-all"
                        style={{
                          background: 'var(--color-terminal-bg)',
                          border: '1px solid var(--color-terminal-border)',
                          color: 'var(--color-text-primary)',
                        }}
                        placeholder="> ENTER_LEADERBOARD_ID_"
                        onFocus={(e) => e.target.style.borderColor = 'var(--color-neon-green)'}
                        onBlur={(e) => e.target.style.borderColor = 'var(--color-terminal-border)'}
                      />
                    </div>
                    <button
                      onClick={handleViewLeaderboard}
                      disabled={loading}
                      className="w-full py-3 font-mono font-medium transition-all scanline-sweep-hover"
                      style={{
                        background: 'transparent',
                        border: '1px solid var(--color-neon-green)',
                        color: 'var(--color-neon-green)',
                        opacity: loading ? 0.5 : 1,
                        cursor: loading ? 'not-allowed' : 'pointer',
                      }}
                      onMouseEnter={(e) => {
                        if (!loading) {
                          e.currentTarget.style.boxShadow = 'var(--glow-green)';
                          e.currentTarget.style.background = 'rgba(0, 255, 65, 0.1)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.boxShadow = 'none';
                        e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      {loading ? '[LOADING...]' : '[> VIEW_RANKINGS]'}
                    </button>

                    {leaderboardData && (
                      <div className="mt-6">
                        <h3 className="font-mono text-sm mb-4 flex items-center gap-2" style={{ color: 'var(--color-neon-green)' }}>
                          <span>╔═══ RANKINGS ═══╗</span>
                        </h3>
                        {leaderboardData.entries?.length > 0 ? (
                          <div className="space-y-2">
                            {leaderboardData.entries.slice(0, 10).map((entry: any, idx: number) => (
                              <div
                                key={idx}
                                className="flex justify-between items-center p-3 font-mono text-sm transition-all"
                                style={{
                                  background: idx < 3 ? 'rgba(0, 255, 65, 0.05)' : 'var(--color-terminal-bg)',
                                  border: '1px solid',
                                  borderColor: idx === 0 ? 'var(--color-neon-magenta)' :
                                               idx === 1 ? 'var(--color-neon-cyan)' :
                                               idx === 2 ? 'var(--color-neon-yellow)' :
                                               'var(--color-terminal-border)',
                                  boxShadow: idx === 0 ? 'var(--glow-magenta)' :
                                            idx === 1 ? 'var(--glow-cyan)' :
                                            idx === 2 ? 'var(--glow-yellow)' : 'none',
                                }}
                              >
                                <div className="flex items-center gap-4">
                                  <span className="font-bold" style={{
                                    color: idx === 0 ? 'var(--color-neon-magenta)' :
                                           idx === 1 ? 'var(--color-neon-cyan)' :
                                           idx === 2 ? 'var(--color-neon-yellow)' :
                                           'var(--color-text-secondary)',
                                    minWidth: '60px'
                                  }}>
                                    RANK_{String(idx + 1).padStart(2, '0')}
                                  </span>
                                  <span className="font-mono text-xs" style={{ color: 'var(--color-text-primary)' }}>
                                    {entry.player.toString().slice(0, 12)}...
                                  </span>
                                </div>
                                <span className="font-bold text-xl" style={{ color: 'var(--color-neon-green)' }}>
                                  {entry.score.toString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-center py-8 font-mono" style={{ color: 'var(--color-text-dim)' }}>
                            &gt; NO_ENTRIES_FOUND
                          </p>
                        )}
                        <div className="mt-4 pt-4 text-xs font-mono" style={{
                          color: 'var(--color-text-secondary)',
                          borderTop: '1px solid var(--color-terminal-border)'
                        }}>
                          TOTAL_SUBMISSIONS: {leaderboardData.totalSubmissions?.toString() || 0}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* STATS Tab */}
                {activeTab === 'stats' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                        &gt; LEADERBOARD_ID
                      </label>
                      <input
                        type="text"
                        value={leaderboardId}
                        onChange={(e) => setLeaderboardId(e.target.value)}
                        className="w-full px-4 py-3 font-mono outline-none transition-all"
                        style={{
                          background: 'var(--color-terminal-bg)',
                          border: '1px solid var(--color-terminal-border)',
                          color: 'var(--color-text-primary)',
                        }}
                        placeholder="> ENTER_LEADERBOARD_ID_"
                        onFocus={(e) => e.target.style.borderColor = 'var(--color-neon-cyan)'}
                        onBlur={(e) => e.target.style.borderColor = 'var(--color-terminal-border)'}
                      />
                    </div>
                    <button
                      onClick={handleViewStats}
                      disabled={loading}
                      className="w-full py-3 font-mono font-medium transition-all scanline-sweep-hover"
                      style={{
                        background: 'transparent',
                        border: '1px solid var(--color-neon-cyan)',
                        color: 'var(--color-neon-cyan)',
                        opacity: loading ? 0.5 : 1,
                        cursor: loading ? 'not-allowed' : 'pointer',
                      }}
                      onMouseEnter={(e) => {
                        if (!loading) {
                          e.currentTarget.style.boxShadow = 'var(--glow-cyan)';
                          e.currentTarget.style.background = 'rgba(0, 217, 255, 0.1)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.boxShadow = 'none';
                        e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      {loading ? '[LOADING...]' : '[> VIEW_MY_STATS]'}
                    </button>

                    {playerData && (
                      <div className="grid grid-cols-2 gap-4 mt-6">
                        <div className="p-4 terminal-window">
                          <div className="text-xs mb-2 font-mono" style={{ color: 'var(--color-text-secondary)' }}>
                            BEST_SCORE
                          </div>
                          <div className="text-3xl font-bold font-mono" style={{ color: 'var(--color-neon-magenta)' }}>
                            {playerData.bestScore?.toString() || 0}
                          </div>
                        </div>
                        <div className="p-4 terminal-window">
                          <div className="text-xs mb-2 font-mono" style={{ color: 'var(--color-text-secondary)' }}>
                            AVG_SCORE
                          </div>
                          <div className="text-3xl font-bold font-mono" style={{ color: 'var(--color-neon-cyan)' }}>
                            {playerData.averageScore?.toString() || 0}
                          </div>
                        </div>
                        <div className="p-4 terminal-window">
                          <div className="text-xs mb-2 font-mono" style={{ color: 'var(--color-text-secondary)' }}>
                            TOTAL_SUBMISSIONS
                          </div>
                          <div className="text-3xl font-bold font-mono" style={{ color: 'var(--color-neon-green)' }}>
                            {playerData.totalSubmissions || 0}
                          </div>
                        </div>
                        <div className="p-4 terminal-window">
                          <div className="text-xs mb-2 font-mono" style={{ color: 'var(--color-text-secondary)' }}>
                            RECENT_SCORES
                          </div>
                          <div className="text-3xl font-bold font-mono" style={{ color: 'var(--color-neon-yellow)' }}>
                            {playerData.recentScores?.length || 0}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* CLOSE Tab */}
                {activeTab === 'close' && (
                  <div className="space-y-4">
                    <div className="p-4 mb-4" style={{
                      background: 'rgba(255, 0, 85, 0.1)',
                      border: '1px solid var(--color-error)'
                    }}>
                      <p className="text-sm font-mono" style={{ color: 'var(--color-error)' }}>
                        ! WARNING: THIS_WILL_DELETE_YOUR_SCORE_HISTORY_AND_RECLAIM_RENT
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                        &gt; LEADERBOARD_ID
                      </label>
                      <input
                        type="text"
                        value={leaderboardId}
                        onChange={(e) => setLeaderboardId(e.target.value)}
                        className="w-full px-4 py-3 font-mono outline-none transition-all"
                        style={{
                          background: 'var(--color-terminal-bg)',
                          border: '1px solid var(--color-terminal-border)',
                          color: 'var(--color-text-primary)',
                        }}
                        placeholder="> ENTER_LEADERBOARD_ID_"
                        onFocus={(e) => e.target.style.borderColor = 'var(--color-error)'}
                        onBlur={(e) => e.target.style.borderColor = 'var(--color-terminal-border)'}
                      />
                    </div>
                    <button
                      onClick={handleClose}
                      disabled={loading}
                      className="w-full py-3 font-mono font-medium transition-all scanline-sweep-hover"
                      style={{
                        background: 'transparent',
                        border: '1px solid var(--color-error)',
                        color: 'var(--color-error)',
                        opacity: loading ? 0.5 : 1,
                        cursor: loading ? 'not-allowed' : 'pointer',
                      }}
                      onMouseEnter={(e) => {
                        if (!loading) {
                          e.currentTarget.style.boxShadow = '0 0 10px rgba(255, 0, 85, 0.5)';
                          e.currentTarget.style.background = 'rgba(255, 0, 85, 0.1)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.boxShadow = 'none';
                        e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      {loading ? '[CLOSING...]' : '[> CLOSE_ACCOUNT]'}
                    </button>
                  </div>
                )}

                {/* Status Messages */}
                {status && (
                  <div
                    className="mt-4 p-4 text-sm font-mono"
                    style={{
                      background: status.startsWith('> SYSTEM:') ? 'rgba(0, 255, 65, 0.1)' :
                                  status.startsWith('> ERROR:') ? 'rgba(255, 0, 85, 0.1)' :
                                  'rgba(0, 217, 255, 0.1)',
                      border: '1px solid',
                      borderColor: status.startsWith('> SYSTEM:') ? 'var(--color-success)' :
                                   status.startsWith('> ERROR:') ? 'var(--color-error)' :
                                   'var(--color-neon-cyan)',
                      color: status.startsWith('> SYSTEM:') ? 'var(--color-success)' :
                             status.startsWith('> ERROR:') ? 'var(--color-error)' :
                             'var(--color-neon-cyan)',
                    }}
                  >
                    {status}
                  </div>
                )}
              </div>
            </div>

            {/* System Info Footer */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="terminal-window p-4">
                <h3 className="font-mono text-xs mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                  PROGRAM_ID
                </h3>
                <p className="font-mono text-xs break-all" style={{ color: 'var(--color-text-primary)' }}>
                  {PROGRAM_ID.toString()}
                </p>
              </div>
              <div className="terminal-window p-4">
                <h3 className="font-mono text-xs mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                  CLUSTER_INFO
                </h3>
                <p className="font-mono text-sm" style={{ color: 'var(--color-neon-cyan)' }}>
                  {CLUSTER.toUpperCase()}
                </p>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-16 pb-8 text-center text-sm font-mono" style={{ color: 'var(--color-text-dim)' }}>
        <span style={{ color: 'var(--color-neon-green)' }}>&gt;</span> BUILT_FOR_SOLANA | SUPERTEAM_BOUNTY_2024
      </footer>
    </div>
  );
}

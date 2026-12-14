import { Bet } from './types';
import { isSupabaseConfigured, supabase } from './supabase';

const requireSupabaseConfig = () => {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured for this deployment. Add the public URL and publishable key.');
};

type BetRow = {
  id: number;
  team: string;
  opponent: string;
  amount: number;
  odds: string;
  date: string;
  description: string | null;
  result: Bet['result'];
  bet_type: string;
  ticket_cost: number;
  payout: number;
};

const fromRow = (row: BetRow): Bet => ({
  id: row.id,
  team: row.team,
  opponent: row.opponent,
  amount: Number(row.amount),
  odds: row.odds,
  date: new Date(`${row.date}T12:00:00`),
  description: row.description || undefined,
  result: row.result,
  betType: row.bet_type,
  ticketCost: Number(row.ticket_cost),
  payout: Number(row.payout),
});

const toRow = (bet: Omit<Bet, 'id'> | Bet) => ({
  team: bet.team,
  opponent: bet.opponent,
  amount: bet.amount,
  odds: bet.odds,
  date: new Date(bet.date).toISOString().slice(0, 10),
  description: bet.description || null,
  result: bet.result,
  bet_type: bet.betType,
  ticket_cost: bet.ticketCost,
  payout: bet.payout,
});

const throwIfError = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};

export const fetchBets = async (): Promise<Bet[]> => {
  requireSupabaseConfig();
  const { data, error } = await supabase.from('bets').select('*').order('date', { ascending: false });
  throwIfError(error);
  return (data || []).map((row) => fromRow(row as BetRow));
};

export const fetchBetById = async (id: number): Promise<Bet> => {
  requireSupabaseConfig();
  const { data, error } = await supabase.from('bets').select('*').eq('id', id).single();
  throwIfError(error);
  return fromRow(data as BetRow);
};

export const createBet = async (bet: Omit<Bet, 'id'>): Promise<Bet> => {
  requireSupabaseConfig();
  const { data, error } = await supabase.from('bets').insert(toRow(bet)).select('*').single();
  throwIfError(error);
  return fromRow(data as BetRow);
};

export const updateBet = async (id: number, bet: Bet): Promise<Bet> => {
  requireSupabaseConfig();
  const { data, error } = await supabase.from('bets').update(toRow(bet)).eq('id', id).select('*').single();
  throwIfError(error);
  return fromRow(data as BetRow);
};

export const deleteBet = async (id: number): Promise<void> => {
  requireSupabaseConfig();
  const { error } = await supabase.from('bets').delete().eq('id', id);
  throwIfError(error);
};

export const isAdmin = async (): Promise<boolean> => {
  requireSupabaseConfig();
  const { data, error } = await supabase.rpc('is_admin');
  if (error) throw new Error(error.message);
  return data === true;
};

export const uploadTicketImage = async (file: File): Promise<string> => {
  requireSupabaseConfig();
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Image must be 10 MB or smaller.');
  const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from('ticket-images').upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
    upsert: false,
  });
  throwIfError(error);
  return supabase.storage.from('ticket-images').getPublicUrl(path).data.publicUrl;
};

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  Expense,
  ExpenseCategory,
  FinancialTransaction,
  PaymentMethod,
  TransactionType,
} from '@/types';

export async function fetchFinancialLedger(): Promise<{
  transactions: FinancialTransaction[];
  expenses: Expense[];
}> {
  if (!isSupabaseConfigured) return { transactions: [], expenses: [] };

  const [txRes, expRes] = await Promise.all([
    supabase.from('financial_transactions').select('*').order('recorded_at', { ascending: false }),
    supabase.from('expenses').select('*').order('expense_date', { ascending: false }),
  ]);

  if (txRes.error) throw new Error(txRes.error.message);

  return {
    transactions: (txRes.data ?? []) as FinancialTransaction[],
    expenses: (expRes.data ?? []) as Expense[],
  };
}

export async function recordFinancialTransaction(input: {
  bookingId: string;
  txType: TransactionType;
  paymentMethod: PaymentMethod;
  amountCentavos: number;
  referenceNo?: string;
  notes?: string;
}): Promise<FinancialTransaction> {
  const { data, error } = await supabase.rpc('record_financial_transaction', {
    p_booking_id: input.bookingId,
    p_tx_type: input.txType,
    p_payment_method: input.paymentMethod,
    p_amount_centavos: input.amountCentavos,
    p_reference_no: input.referenceNo || null,
    p_notes: input.notes || null,
  });
  if (error) throw new Error(error.message);
  return data as FinancialTransaction;
}

export async function saveExpense(input: {
  category: ExpenseCategory;
  description: string;
  amountCentavos: number;
  vehicleId?: string | null;
  expenseDate: string;
  recordedBy?: string | null;
}): Promise<Expense> {
  const { data, error } = await supabase
    .from('expenses')
    .insert({
      category: input.category,
      description: input.description,
      amount_centavos: input.amountCentavos,
      vehicle_id: input.vehicleId || null,
      expense_date: input.expenseDate,
      recorded_by: input.recordedBy || null,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Expense;
}

export async function deleteExpense(id: string): Promise<void> {
  const { error } = await supabase.from('expenses').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

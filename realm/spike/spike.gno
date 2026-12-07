package spike

import (
	"chain"
	"chain/banker"
	"chain/runtime/unsafe"
	"strconv"
)

// Spike realm: proves the two coin-flow primitives Drip Tavern needs,
// with the smallest possible surface. Throwaway — the real realm lives
// in realm/driptavern/ and reuses this exact pattern.

var realmAddr address

func init(cur realm) {
	realmAddr = cur.Address()
}

// Fund accepts ugnot sent with the call.
// Payment check pair (docs/resources/effective-gno.md § Verifying inbound
// Coin payments): IsUserCall() guarantees the -send coins landed at this
// realm, so unsafe.OriginSend() agrees with actual receipt. Keep the two
// checks together — either one alone reopens the bypass.
func Fund(cur realm) int64 {
	if !cur.Previous().IsUserCall() {
		panic("Fund must be called directly by an EOA (maketx call)")
	}
	sent := unsafe.OriginSend().AmountOf("ugnot")
	if sent <= 0 {
		panic("Fund requires ugnot sent with the call")
	}
	return PoolBalance()
}

// PayOut sends amount ugnot from the realm pool to `to`.
// The banker is constructed fresh on every call and never stored:
// a BankerTypeRealmSend banker is an irrevocable spending capability
// (see chain/banker docs), so it must not escape this function.
func PayOut(cur realm, to address, amount int64) {
	if amount <= 0 {
		panic("PayOut amount must be positive")
	}
	b := banker.NewBanker(banker.BankerTypeRealmSend, cur)
	if b.GetCoin(realmAddr, "ugnot") < amount {
		panic("PayOut: insufficient pool balance")
	}
	b.SendCoins(realmAddr, to, chain.Coins{chain.NewCoin("ugnot", amount)})
}

// PoolBalance returns the realm's actual ugnot balance from bank state.
func PoolBalance() int64 {
	return banker.NewReadonlyBanker().GetCoin(realmAddr, "ugnot")
}

func Render(path string) string {
	return "# Spike\n\nPool balance: " + strconv.FormatInt(PoolBalance(), 10) + " ugnot\n"
}

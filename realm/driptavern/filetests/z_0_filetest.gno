// PKGPATH: gno.land/r/driptavern/main

package main

import (
	"chain"
	"chain/banker"
	"testing"

	"gno.land/r/driptavern"
)

func main(cur realm) {
	mainAddr := chain.PackageAddress("gno.land/r/driptavern/main")
	tavernAddr := chain.PackageAddress("gno.land/r/driptavern")
	userA := address("g1dmt3sa5ucvecxuhf3j6ne5r0e3z4x7h6c03xc0")

	// Fund pool with 10 GNOT (10_000_000 ugnot).
	testing.IssueCoins(mainAddr, chain.Coins{{Denom: "ugnot", Amount: 10000000}})
	testing.SetOriginSend(chain.Coins{{Denom: "ugnot", Amount: 10000000}})
	testing.SetRealm(testing.NewUserRealm(mainAddr))
	banker_ := banker.NewBanker(banker.BankerTypeRealmSend, cur)
	banker_.SendCoins(mainAddr, tavernAddr, chain.Coins{{Denom: "ugnot", Amount: 10000000}})
	println("fund returned pool:", driptavern.Fund(cross(cur)))

	// Day 0: user A claims -> streak 1, 0.1 GNOT out.
	testing.SetRealm(testing.NewUserRealm(userA))
	println("today:", driptavern.Today())
	println("claim 1 streak:", driptavern.Claim(cross(cur)))
	println("pool:", driptavern.PoolBalance())
	println("userA balance:", banker_.GetCoin(userA, "ugnot"))

	// Day 1 (17280 heights = 86400s): claim again -> streak 2.
	testing.SkipHeights(17280)
	println("today:", driptavern.Today())
	println("claim 2 streak:", driptavern.Claim(cross(cur)))

	// Skip day 2 entirely, claim on day 3 -> streak resets to 1.
	testing.SkipHeights(34560)
	println("today:", driptavern.Today())
	println("claim 3 streak:", driptavern.Claim(cross(cur)))
	println("userA total:", driptavern.TotalOf(userA))
	println("total claims:", driptavern.TotalClaims())
}

// Output:
// fund returned pool: 10000000
// today: 14288
// claim 1 streak: 1
// pool: 9900000
// userA balance: 100000
// today: 14289
// claim 2 streak: 2
// today: 14291
// claim 3 streak: 1
// userA total: 3
// total claims: 3

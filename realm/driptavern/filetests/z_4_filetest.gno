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
	userB := chain.PackageAddress("gno.land/r/driptavern/userb")

	// Fund pool with 10 GNOT.
	testing.IssueCoins(mainAddr, chain.Coins{{Denom: "ugnot", Amount: 10000000}})
	testing.SetOriginSend(chain.Coins{{Denom: "ugnot", Amount: 10000000}})
	testing.SetRealm(testing.NewUserRealm(mainAddr))
	banker_ := banker.NewBanker(banker.BankerTypeRealmSend, cur)
	banker_.SendCoins(mainAddr, tavernAddr, chain.Coins{{Denom: "ugnot", Amount: 10000000}})
	driptavern.Fund(cross(cur))

	// Day 0: A, B and mainAddr (user C) all claim -> streak 1 each.
	testing.SetRealm(testing.NewUserRealm(userA))
	driptavern.Claim(cross(cur))
	testing.SetRealm(testing.NewUserRealm(userB))
	driptavern.Claim(cross(cur))
	testing.SetRealm(testing.NewUserRealm(mainAddr))
	driptavern.Claim(cross(cur))

	// Day 1: A and B claim -> streak 2 each.
	testing.SkipHeights(17280)
	testing.SetRealm(testing.NewUserRealm(userA))
	driptavern.Claim(cross(cur))
	testing.SetRealm(testing.NewUserRealm(userB))
	driptavern.Claim(cross(cur))

	// Day 2: only A claims -> streak 3.
	testing.SkipHeights(17280)
	testing.SetRealm(testing.NewUserRealm(userA))
	driptavern.Claim(cross(cur))

	top := driptavern.TopStreaks()
	println("leaderboard size:", len(top))
	println("rank 1 streak:", top[0].Streak, "total:", top[0].Total)
	println("rank 1 is userA:", top[0].Addr.String() == userA.String())
	println("rank 2 streak:", top[1].Streak)
	println("rank 3 streak:", top[2].Streak)
	println("streak of B:", driptavern.StreakOf(userB))
	println("can A claim today:", driptavern.CanClaim(userA))
	println("can B claim today:", driptavern.CanClaim(userB))
}

// Output:
// leaderboard size: 3
// rank 1 streak: 3 total: 3
// rank 1 is userA: true
// rank 2 streak: 2
// rank 3 streak: 1
// streak of B: 2
// can A claim today: false
// can B claim today: true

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

	// Fund pool with 1 GNOT.
	testing.IssueCoins(mainAddr, chain.Coins{{Denom: "ugnot", Amount: 1000000}})
	testing.SetOriginSend(chain.Coins{{Denom: "ugnot", Amount: 1000000}})
	testing.SetRealm(testing.NewUserRealm(mainAddr))
	banker_ := banker.NewBanker(banker.BankerTypeRealmSend, cur)
	banker_.SendCoins(mainAddr, tavernAddr, chain.Coins{{Denom: "ugnot", Amount: 1000000}})
	driptavern.Fund(cross(cur))

	// First claim today succeeds; second claim the same day must panic.
	testing.SetRealm(testing.NewUserRealm(userA))
	driptavern.Claim(cross(cur))
	driptavern.Claim(cross(cur))
}

// Error:
// already claimed today — come back tomorrow

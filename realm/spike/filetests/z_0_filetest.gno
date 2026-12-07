// PKGPATH: gno.land/r/spike/main

package main

import (
	"chain"
	"chain/banker"
	"testing"

	"gno.land/r/spike"
)

func main(cur realm) {
	mainAddr := chain.PackageAddress("gno.land/r/spike/main")
	spikeAddr := chain.PackageAddress("gno.land/r/spike")
	beneficiary := address("g1dmt3sa5ucvecxuhf3j6ne5r0e3z4x7h6c03xc0")

	// Simulate an EOA call with -send 1000ugnot.
	testing.IssueCoins(mainAddr, chain.Coins{{Denom: "ugnot", Amount: 1000}})
	testing.SetOriginSend(chain.Coins{{Denom: "ugnot", Amount: 1000}})
	testing.SetRealm(testing.NewUserRealm(mainAddr))

	// Credit the realm the way the chain would on -send.
	banker_ := banker.NewBanker(banker.BankerTypeRealmSend, cur)
	banker_.SendCoins(mainAddr, spikeAddr, chain.Coins{{Denom: "ugnot", Amount: 1000}})

	println("pool before fund:", spike.PoolBalance())
	funded := spike.Fund(cross(cur))
	println("fund returned pool:", funded)
	println("pool after fund:", spike.PoolBalance())

	spike.PayOut(cross(cur), beneficiary, 400)
	println("pool after payout:", spike.PoolBalance())
	println("beneficiary balance:", banker_.GetCoin(beneficiary, "ugnot"))
}

// Output:
// pool before fund: 1000
// fund returned pool: 1000
// pool after fund: 1000
// pool after payout: 600
// beneficiary balance: 400

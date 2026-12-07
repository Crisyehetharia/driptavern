// PKGPATH: gno.land/r/driptavern/main

package main

import (
	"testing"

	"gno.land/r/driptavern"
)

func main(cur realm) {
	userA := address("g1dmt3sa5ucvecxuhf3j6ne5r0e3z4x7h6c03xc0")

	// Pool was never funded: Claim must refuse instead of paying from nothing.
	testing.SetRealm(testing.NewUserRealm(userA))
	driptavern.Claim(cross(cur))
}

// Error:
// pool is empty — ask the deployer to fund it

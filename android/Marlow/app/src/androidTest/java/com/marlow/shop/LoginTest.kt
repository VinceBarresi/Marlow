package com.marlow.shop

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.performClick
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class LoginTest {
  @get:Rule val compose = createAndroidComposeRule<MainActivity>()

  private lateinit var app: MarlowRobot

  @Before
  fun setUp() {
    app = MarlowRobot(compose)
  }

  @Test
  fun signsInAndOpensTheShop() {
    app.openShop()
    compose.waitForIdle()
    check(app.exists("shop-search"))
  }

  @Test
  fun signsOutFromAccount() {
    app.openShop()
    app.openTab("tab-account")
    app.waitFor("account-email")
    app.scrollTo("account-logout").performClick()
    app.waitFor("login-submit")
  }
}

package com.marlow.shop

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.junit4.AndroidComposeTestRule
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextReplacement
import androidx.test.ext.junit.rules.ActivityScenarioRule

/** In-stock catalog row. Search "clock" returns this SKU. */
const val CLOCK_SKU = "BED-10331"

class MarlowRobot(private val rule: AndroidComposeTestRule<ActivityScenarioRule<MainActivity>, MainActivity>) {
  fun openShop() {
    rule.waitUntil(20_000) { exists("login-email") || exists("shop-search") }
    if (exists("login-email")) {
      node("login-submit").performClick()
    }
    waitFor("shop-search")
  }

  fun openTab(tag: String) {
    waitFor(tag)
    node(tag).performClick()
  }

  fun searchShop(text: String) {
    waitFor("shop-search")
    node("shop-search").performTextReplacement(text)
  }

  fun openClock() {
    val row = "product-$CLOCK_SKU"
    if (!exists(row)) {
      searchShop("clock")
    }
    waitFor(row)
    node(row).performClick()
    waitFor("product-name")
  }

  fun scrollTo(tag: String): SemanticsNodeInteraction {
    waitFor(tag)
    val target = node(tag)
    return runCatching { target.performScrollTo() }.getOrDefault(target)
  }

  fun waitFor(tag: String, timeoutMillis: Long = 20_000) {
    rule.waitUntil(timeoutMillis) { exists(tag) }
  }

  fun exists(tag: String): Boolean =
    rule.onAllNodesWithTag(tag, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty()

  fun existsWithPrefix(prefix: String): Boolean = rule
    .onAllNodes(hasTestTagPrefix(prefix), useUnmergedTree = true)
    .fetchSemanticsNodes()
    .isNotEmpty()

  fun node(tag: String): SemanticsNodeInteraction = rule.onAllNodesWithTag(tag, useUnmergedTree = true)[0]

  fun assertTextContains(tag: String, text: String) {
    node(tag).assertTextContains(text, substring = true, ignoreCase = true)
  }
}

private fun hasTestTagPrefix(prefix: String): SemanticsMatcher =
  SemanticsMatcher("TestTag starts with $prefix") { node ->
    node.config.getOrNull(SemanticsProperties.TestTag)?.startsWith(prefix) == true
  }

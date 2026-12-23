import { Link } from "react-router-dom";

import CalculatorSection from "../components/calculator/CalculatorSection";
import LoanPayoffCard from "../components/calculator/LoanPayoffCard";
import EquityBreakevenCard from "../components/calculator/EquityBreakevenCard";
import Icon from "../components/icons/Icon";

export default function PropertyCalculator() {

  return (

    <div className="page-container">

      <Link
        to="/home"
        className="page-subtitle"
      >
        ← Back to Home
      </Link>

      <section className="page-header">

        <p className="page-subtitle">

          Professional Investor Tools

        </p>

        <h1 className="page-title">

          <Icon name="calculator" size="1.15em" className="icon-text" />Property Financial Toolkit

        </h1>

        <p className="page-subtitle">

          Calculate, analyse and plan your property investments with professional financial tools.

        </p>

      </section>

      <div
        className="card"
        style={{
          marginBottom: 24,
        }}
      >

        <h3
          style={{
            marginTop: 0,
          }}
        >

          Available Tools

        </h3>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
          }}
        >

          <span><Icon name="bank" size="1.15em" className="icon-text" />Loan Payoff</span>

          <span><Icon name="money" size="1.15em" className="icon-text" />Equity & Breakeven</span>

          <span style={{ opacity: 0.5 }}>
            <Icon name="trend" size="1.15em" className="icon-text" />Refinance (Coming Soon)
          </span>

          <span style={{ opacity: 0.5 }}>
            <Icon name="home" size="1.15em" className="icon-text" />Rental Yield
          </span>

          <span style={{ opacity: 0.5 }}>
            <Icon name="money" size="1.15em" className="icon-text" />Cashflow
          </span>

          <span style={{ opacity: 0.5 }}>
            <Icon name="bars" size="1.15em" className="icon-text" />Capital Growth
          </span>

          <span style={{ opacity: 0.5 }}>
            <Icon name="target" size="1.15em" className="icon-text" />Sell vs Hold
          </span>

        </div>

      </div>

      <CalculatorSection
        title="Loan Payoff Calculator"
        emoji="bank"
        defaultOpen
      >

        <LoanPayoffCard />

      </CalculatorSection>

      <CalculatorSection
        title="Equity & Breakeven Calculator"
        emoji="money"
      >

        <EquityBreakevenCard />

      </CalculatorSection>

    </div>

  );

}